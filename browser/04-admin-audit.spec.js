/**
 * OPS-112 FLOW D — Admin audit center (chosen 4th flow: the shipped Admin
 * Audit UI is the canonical Operations audit surface, and it lets the suite
 * verify that the ticket creation performed through the REAL backend in the
 * global setup produced a real, filterable audit row — login → filter by
 * action + entity type → open the row drawer with the masked payload).
 */
const { test, expect, login } = require("./helpers");

test("FLOW D: admin filters the audit center and opens the real ticket event", async ({ page, actors }) => {
  const { admin, ticket } = actors;

  await login(page, admin);
  await page.goto("/admin/audit");

  const table = page.getByRole("table", { name: "رخدادهای حسابرسی" });
  await expect(table).toBeVisible();

  // filter down to ticket-creation events; the probe ticket is the newest
  await page.getByLabel("رخداد (action)").fill("support.ticket.created");
  await page.getByLabel("نوع موجودیت").fill("support.ticket");

  const hit = table.getByRole("row", { name: /support\.ticket\.created/ }).first();
  await expect(hit).toBeVisible();

  // the drawer of THIS row carries the real entity reference + masked payload
  await hit.click();
  const drawer = page.getByText("جزئیات رخداد").locator("..");
  await expect(drawer.getByText(`support.ticket/${ticket.id}`)).toBeVisible();
  await expect(drawer.getByText(/پوشانده‌شده توسط سرور/)).toBeVisible();
});
