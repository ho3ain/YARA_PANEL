/**
 * OPS-112 FLOW A — Support agent.
 *
 * login → Support Inbox → find the seeded ticket → open it → inspect the
 * conversation → reply → change status → the UI shows the authoritative
 * server state after every mutation (no optimistic fabrication).
 *
 * The audit leg of this flow is verified through the canonical Admin Audit
 * surface in 04-admin-audit.spec.js (the support workspace does not expose
 * audit rows in its own routes — documented in the phase report).
 */
const { test, expect, login } = require("./helpers");

test("FLOW A: support agent answers and progresses a real ticket", async ({ page, actors }) => {
  const { agent, ticket } = actors;
  const run = ticket.subject.split(" ")[0];
  const reply = `${run} پاسخ کارشناس در مرورگر`;

  await login(page, agent);

  // ── inbox loads real data and finds the seeded ticket ──
  await page.goto("/support/tickets");
  const search = page.getByLabel("جست‌وجو در موضوع و پیام‌ها");
  await expect(search).toBeVisible();
  await search.fill(ticket.subject);
  await page.getByRole("button", { name: "جست‌وجو" }).click();
  const item = page.getByRole("link", { name: `مشاهدهٔ تیکت ${ticket.subject}` });
  await expect(item).toBeVisible();

  // ── open the ticket: the seeded customer message is really there ──
  await item.click();
  await expect(page).toHaveURL(new RegExp(`/support/tickets/${ticket.id}$`));
  await expect(page.getByText(`${run} پیام اولیه بیمار`)).toBeVisible();

  // ── reply: after send, the thread refetches and shows the agent message ──
  await page.getByLabel("متن پاسخ").fill(reply);
  await page.getByRole("button", { name: "ارسال" }).click();
  await expect(page.getByText(reply)).toBeVisible();

  // ── status: NEW → OPEN through the state-machine select; chip updates ──
  const statusField = page.getByLabel("تغییر وضعیت");
  await expect(statusField).toBeVisible();
  await statusField.click();
  await page.getByRole("option", { name: "باز" }).click();
  const chip = page.locator(".MuiChip-label", { hasText: "باز" });
  await expect(chip.first()).toBeVisible();
});
