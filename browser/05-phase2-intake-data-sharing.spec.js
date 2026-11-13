/**
 * Phase 2 full-stack browser verification:
 *   1. Admin opens /admin/intake-governance -> sees AI boundary inactive ->
 *      creates question + submits for review -> views Governance Events + Data Sharing Audit.
 *   2. Doctor opens /doctor/clinical-review -> claims + approves Admin's question ->
 *      proposes a clinical question -> anti-self-approval 403 blocks approving own proposal.
 *   3. Admin publishes the doctor-approved question -> verifies PUBLISHED state + real persistence.
 *
 * Uses zero mocks/intercepts: drives live Vite panel -> live NestJS backend -> PostgreSQL + Redis.
 * Captures console errors, uncaught pageerrors, and HTTP >= 500 responses across all navigations.
 */
const { Client } = require("pg");
const { test, expect, login } = require("./helpers");
const { DB } = require("./global-setup.js");

test.describe("Phase 2 Intake Governance, SoD Clinical Review & Data Sharing Audit (real stack)", () => {
  const createdQuestionKeys = [];

  test.afterAll(async () => {
    if (!createdQuestionKeys.length) return;
    const c = new Client(DB);
    await c.connect();
    try {
      await c.query(
        `DELETE FROM audit.medical_audit_log WHERE entity_type LIKE 'intake_%' AND entity_id IN (SELECT question_id FROM intake.clinical_questions WHERE question_key = ANY($1))`,
        [createdQuestionKeys],
      ).catch(() => {});
      await c.query(
        `DELETE FROM intake.governance_events WHERE entity_id IN (SELECT question_id FROM intake.clinical_questions WHERE question_key = ANY($1))`,
        [createdQuestionKeys],
      ).catch(() => {});
      await c.query(
        `DELETE FROM intake.clinical_questions WHERE question_key = ANY($1)`,
        [createdQuestionKeys],
      );
    } finally {
      await c.end();
    }
  });

  test("Admin creates & submits question, Doctor reviews/approves + SoD blocks self-approval, Admin publishes & checks audit", async ({
    browser,
    actors,
  }) => {
    const stamp = Date.now().toString(36);
    const adminQKey = `pw_p2_q_${stamp}`;
    const adminQLabel = `سوال تست مرورگر ${stamp}`;
    const docQKey = `pw_p2_doc_${stamp}`;
    const docQLabel = `پیشنهاد پزشک مرورگر ${stamp}`;
    createdQuestionKeys.push(adminQKey, docQKey);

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

    // 1. Admin creates Draft question and submits for clinical review
    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    attachErrorMonitors(adminPage);

    await login(adminPage, actors.admin);
    await adminPage.goto("/admin/intake-governance");
    await expect(
      adminPage.getByRole("heading", { name: "حاکمیت شرح‌حال، بانک سوالات و قوانین بالینی (فاز ۲)" }),
    ).toBeVisible();
    await expect(adminPage.getByText(/غیرفعال \(موتور قطعی قوانین فعال است\)/)).toBeVisible();

    await adminPage.getByRole("tab", { name: "۲. بانک سوالات بالینی" }).click();
    await adminPage.getByLabel("کلید سوال (question_key)").fill(adminQKey);
    await adminPage.getByLabel("عنوان فارسی سوال").fill(adminQLabel);
    await adminPage.getByRole("button", { name: "ثبت سوال در بانک" }).click();
    await expect(adminPage.getByText("پیش‌نویس سوال به بانک اضافه شد.")).toBeVisible();

    const adminRow = adminPage.locator("tr", { hasText: adminQKey });
    await expect(adminRow).toBeVisible();
    await adminRow.getByRole("button", { name: "ارسال بررسی" }).click();
    await expect(adminPage.getByText("سوال برای بازبینی بالینی ارسال شد.")).toBeVisible();

    // Verify Governance Audit tab & Data Sharing Audit page load cleanly
    await adminPage.getByRole("tab", { name: "۵. حسابرسی و تاریخچه حاکمیت" }).click();
    await expect(adminPage.getByText(adminQKey).first()).toBeVisible();

    await adminPage.goto("/admin/data-sharing-audit");
    await expect(
      adminPage.getByRole("heading", { name: "حاکمیت دسترسی و ممیزی اشتراک‌گذاری داده بالینی" }),
    ).toBeVisible();
    await expect(adminPage.getByRole("table")).toBeVisible();

    // 2. Doctor claims & approves Admin's question, then tries approving own proposal (403 SoD)
    const docContext = await browser.newContext();
    const docPage = await docContext.newPage();
    attachErrorMonitors(docPage);

    await login(docPage, actors.doctor);
    await docPage.goto("/doctor/clinical-review");
    await expect(
      docPage.getByRole("heading", { name: "میز بازبینی و تایید بالینی (پزشک / داروساز)" }),
    ).toBeVisible();

    const queueRow = docPage.locator("tr", { hasText: adminQLabel });
    await expect(queueRow).toBeVisible();
    await queueRow.getByRole("button", { name: "شروع بررسی" }).click();
    await expect(queueRow.getByText("CLINICAL_REVIEW")).toBeVisible();
    await queueRow.getByRole("button", { name: "تأیید" }).click();
    await expect(docPage.locator("tr", { hasText: adminQLabel })).toHaveCount(0);

    // Doctor proposes new clinical question -> SoD forbids Doctor from self-approving it
    await docPage.getByRole("tab", { name: "پیشنهاد سوال بالینی جدید" }).click();
    await docPage.getByLabel("کلید سوال").fill(docQKey);
    await docPage.getByLabel("متن فارسی سوال").fill(docQLabel);
    await docPage.getByRole("button", { name: "ثبت پیشنهاد بالینی" }).click();
    await expect(docPage.getByText(/پیشنهاد سوال بالینی ثبت شد/)).toBeVisible();

    await docPage.getByRole("tab", { name: /صف بازبینی/ }).click();
    const ownRow = docPage.locator("tr", { hasText: docQLabel });
    await expect(ownRow).toBeVisible();
    await ownRow.getByRole("button", { name: "تأیید" }).click();
    await expect(docPage.getByText(/تفکیک وظایف \(۴۰۳\)/)).toBeVisible();

    await docContext.close();

    // 3. Admin reloads intake governance & publishes the Doctor-approved question
    await adminPage.goto("/admin/intake-governance");
    await adminPage.getByRole("tab", { name: "۲. بانک سوالات بالینی" }).click();
    await adminPage.getByLabel("جستجو در بانک سوالات").fill(adminQKey);
    const approvedRow = adminPage.locator("tr", { hasText: adminQKey });
    await expect(approvedRow.getByText("تأیید بالینی‌شده")).toBeVisible();
    await approvedRow.getByRole("button", { name: "انتشار" }).click();
    await expect(adminPage.getByText("سوال در بانک منتشر شد.")).toBeVisible();
    await expect(adminPage.locator("tr", { hasText: adminQKey }).getByText("منتشرشده")).toBeVisible();

    // 4. Phase 2.1 & 2.2 browser checks against live backend
    await adminPage.getByRole("tab", { name: "۲. بانک سوالات بالینی" }).click();
    await adminPage.getByLabel("نوع سوال").click();
    await expect(adminPage.getByRole("option", { name: "DATETIME" })).toBeVisible();
    await expect(adminPage.getByRole("option", { name: "DURATION" })).toBeVisible();
    await expect(adminPage.getByRole("option", { name: "FILE_DOCUMENT_REFERENCE" })).toBeVisible();
    await adminPage.keyboard.press("Escape");

    await adminPage.getByRole("tab", { name: "۴. قوانین قطعی و ایمنی" }).click();
    await expect(adminPage.getByText(/سازنده گرافیکی قانون/)).toBeVisible();

    await adminPage.getByRole("tab", { name: "۶. داشبورد تأیید و وضعیت نسخه‌ها" }).click();
    await expect(adminPage.getByText(/در انتظار تأیید:/)).toBeVisible();

    await adminPage.getByRole("tab", { name: "۷. مدیریت کشورها و قوانین منطقه‌ای" }).click();
    await expect(adminPage.getByText("DE").first()).toBeVisible();

    await adminPage.getByRole("tab", { name: "۸. نگهداری داده و توقف قانونی" }).click();
    await expect(adminPage.getByText("template_clinical_documents")).toBeVisible();
    await adminPage.getByRole("button", { name: "شبیه‌سازی (Dry-Run)" }).click();
    await expect(adminPage.getByText(/شبیه‌سازی آزمایشی/)).toBeVisible();

    // Also verify Consultation Lifecycle page loads cleanly with CaseClinicalSharingPanel wiring
    await adminPage.goto("/consultation-lifecycle");
    await expect(adminPage.getByRole("main")).toBeVisible();

    await adminContext.close();
    expect(runtimeErrors).toEqual([]);
  });
});
