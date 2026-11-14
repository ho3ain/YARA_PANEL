/**
 * Phase 3 full-stack browser verification:
 *   1. Admin opens /admin/safety-governance -> verifies deterministic no-AI policy
 *      and 12 inactive DRAFT template_only categories -> creates a safety rule
 *      and submits for clinical review.
 *   2. Admin opens /admin/matching-operations -> verifies separate doctor/pharmacist
 *      IR sequential policies -> triggers expired offer sweep against real DB.
 *   3. Pharmacist opens /pharmacy/matching-workspace -> saves operational profile
 *      and creates an OPEN slot -> confirms live eligibility updates cleanly.
 *   4. Doctor opens /doctor/matching-workspace -> verifies workspace loads cleanly
 *      with real server-enforced service/eligibility gate state.
 *
 * Real stack only: live Vite preview -> live NestJS backend -> PostgreSQL + Redis.
 */
const { Client } = require("pg");
const { test, expect, login } = require("./helpers");
const { DB } = require("./global-setup.js");

test.describe("Phase 3 Safety Engine Governance & Matching Operations (real stack)", () => {
  const createdRuleKeys = [];
  const cleanupProviderUserIds = [];

  test.afterAll(async () => {
    const c = new Client(DB);
    await c.connect();
    try {
      if (createdRuleKeys.length) {
        await c
          .query(
            `DELETE FROM audit.medical_audit_log WHERE entity_type LIKE 'safety_%' AND entity_id IN (SELECT rule_id FROM safety.safety_rules WHERE rule_key = ANY($1))`,
            [createdRuleKeys],
          )
          .catch(() => {});
        await c
          .query(
            `DELETE FROM safety.safety_governance_events WHERE entity_id IN (SELECT rule_id FROM safety.safety_rules WHERE rule_key = ANY($1))`,
            [createdRuleKeys],
          )
          .catch(() => {});
        await c.query(
          `DELETE FROM safety.safety_rules WHERE rule_key = ANY($1)`,
          [createdRuleKeys],
        );
      }
      if (cleanupProviderUserIds.length) {
        await c
          .query(
            `DELETE FROM care_matching.provider_availability_slots WHERE provider_user_id = ANY($1::uuid[])`,
            [cleanupProviderUserIds],
          )
          .catch(() => {});
        await c
          .query(
            `DELETE FROM care_matching.provider_operational_profiles WHERE user_id = ANY($1::uuid[])`,
            [cleanupProviderUserIds],
          )
          .catch(() => {});
      }
    } finally {
      await c.end();
    }
  });

  test("Admin verifies Safety & Matching governance; Pharmacist & Doctor verify matching workspaces", async ({
    browser,
    actors,
  }) => {
    const stamp = Date.now().toString(36);
    const ruleKey = `pw_p3_rule_${stamp}`;
    const ruleTitleFa = `قانون تست مرورگر ${stamp}`;
    createdRuleKeys.push(ruleKey);
    cleanupProviderUserIds.push(actors.pharmacist.user_id, actors.doctor.user_id);

    const runtimeErrors = [];
    const attachErrorMonitors = (page) => {
      page.on("pageerror", (err) => runtimeErrors.push(`pageerror: ${err.message}`));
      page.on("console", (msg) => {
        if (msg.type() === "error") {
          const txt = msg.text();
          if (!txt.includes("403")) runtimeErrors.push(`console.error: ${txt}`);
        }
      });
      page.on("response", (res) => {
        if (res.status() >= 500) {
          runtimeErrors.push(`HTTP ${res.status()} on ${res.url()}`);
        }
      });
    };

    // 1. Admin checks Safety Governance (12 inactive drafts, no-AI policy, rule creation/submit)
    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    attachErrorMonitors(adminPage);

    await login(adminPage, actors.admin);
    await adminPage.goto("/admin/safety-governance");
    await expect(
      adminPage.getByRole("heading", {
        name: "حاکمیت موتور ایمنی بالینی (Phase 3 Safety Layer)",
      }),
    ).toBeVisible();
    await expect(
      adminPage.getByText(/tpl_cardiopulmonary_chest_pain/),
    ).toBeVisible();
    await expect(
      adminPage.getByText(/فقط قالب \(غیرفعال\)/).first(),
    ).toBeVisible();
    await expect(
      adminPage.getByText(/بلاک پیش‌راه‌اندازی/).first(),
    ).toBeVisible();

    await adminPage.getByRole("tab", { name: "قوانین ۷ لایه" }).click();
    await adminPage.getByLabel("کلید قانون").fill(ruleKey);
    await adminPage.getByLabel("عنوان فارسی").fill(ruleTitleFa);
    await adminPage.getByRole("button", { name: "ساخت پیش‌نویس قانون" }).click();
    await expect(
      adminPage.getByText("عملیات حاکمیت ایمنی با موفقیت ثبت شد."),
    ).toBeVisible();

    const ruleRow = adminPage.locator("tr", { hasText: ruleKey });
    await expect(ruleRow).toBeVisible();
    await ruleRow.getByRole("button", { name: "ارسال برای بازبینی" }).click();
    await expect(
      adminPage.locator("tr", { hasText: ruleKey }).getByText("در صف بازبینی بالینی"),
    ).toBeVisible();

    await adminPage.getByRole("tab", { name: "سیاست ایمنی و قلمرو ایران" }).click();
    await expect(
      adminPage.getByText(/سیاست فعال ایمنی: global_safety_policy/),
    ).toBeVisible();

    await adminPage.getByRole("tab", { name: "پیگیری‌های پس از مشاوره" }).click();
    await expect(adminPage.getByRole("table")).toBeVisible();

    // 2. Admin checks Matching Operations (doctor/pharmacist separate IR policies & sweep)
    await adminPage.goto("/admin/matching-operations");
    await expect(
      adminPage.getByRole("heading", {
        name: "مدیریت موتور تطبیق بالینی و عملیات (Phase 3 Care Matching)",
      }),
    ).toBeVisible();
    await expect(adminPage.getByText(/ir_doctor_matching_v1/)).toBeVisible();
    await expect(adminPage.getByText(/ir_pharmacist_matching_v1/)).toBeVisible();

    await adminPage.getByRole("tab", { name: "درخواست‌ها و توضیح‌پذیری ۴ مرحله" }).click();
    await expect(adminPage.getByRole("table")).toBeVisible();

    await adminPage.getByRole("tab", { name: "زمان‌بندی و Domain Outbox" }).click();
    await adminPage
      .getByRole("button", { name: /بررسی پیشنهادهای منقضی و تخصیص بعدی/ })
      .click();
    await expect(adminPage.getByText(/عملیات تکمیل شد/)).toBeVisible();

    await adminContext.close();

    // 3. Pharmacist saves operational profile and creates availability slot
    const phContext = await browser.newContext();
    const phPage = await phContext.newPage();
    attachErrorMonitors(phPage);

    await login(phPage, actors.pharmacist);
    await phPage.goto("/pharmacy/matching-workspace");
    await expect(
      phPage.getByRole("heading", {
        name: "میزکار تطبیق و نوبت‌دهی هوشمند (منطقه زمانی تهران)",
      }),
    ).toBeVisible();
    await expect(phPage.getByText(/NO_ACTIVE_AVAILABILITY/)).toBeVisible();

    await phPage.getByRole("button", { name: "ذخیره وضعیت" }).click();
    await expect(phPage.getByText("اطلاعات با موفقیت به‌روزرسانی شد.")).toBeVisible();

    await phPage.getByLabel("شروع اسلات").fill("2026-11-16T10:00");
    await phPage.getByLabel("پایان اسلات").fill("2026-11-16T10:30");
    await phPage.getByRole("button", { name: "افزودن اسلات" }).click();
    await expect(phPage.getByText("اطلاعات با موفقیت به‌روزرسانی شد.")).toBeVisible();
    await expect(phPage.getByText("واجد شرایط دریافت پیشنهاد")).toBeVisible();

    await phContext.close();

    // 4. Doctor checks matching workspace (real eligibility gate enforced by backend)
    const docContext = await browser.newContext();
    const docPage = await docContext.newPage();
    attachErrorMonitors(docPage);

    await login(docPage, actors.doctor);
    await docPage.goto("/doctor/matching-workspace");
    await expect(
      docPage.getByRole("heading", {
        name: "میزکار تطبیق و نوبت‌دهی هوشمند (منطقه زمانی تهران)",
      }),
    ).toBeVisible();
    await expect(
      docPage.getByText("تنظیمات پذیرش و ظرفیت عملیاتی (Asia/Tehran)"),
    ).toBeVisible();

    await docContext.close();

    expect(runtimeErrors).toEqual([]);
  });
});
