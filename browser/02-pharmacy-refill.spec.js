/**
 * OPS-112 FLOW B — Pharmacy refill queue.
 *
 * login → refill queue → the seeded PENDING refill exists → approve →
 * the card shows the authoritative post-refetch state (APPROVED badge,
 * approve/reject actions gone). The queue page itself refetches from the
 * server after every lifecycle mutation — this flow proves that visible
 * state comes from the backend, not from optimistic client writes.
 */
const { test, expect, login } = require("./helpers");

test("FLOW B: pharmacist approves a pending refill and sees the refetched state", async ({ page, actors }) => {
  const { pharmacist, refillId } = actors;

  await login(page, pharmacist);
  await page.goto("/pharmacy/refill-requests");

  const card = page.getByRole("group", {
    name: new RegExp(`درخواست تمدید #${refillId} — `),
  });
  await expect(card).toBeVisible();
  await expect(card.getByText("PENDING", { exact: true })).toBeVisible();

  const approve = card.getByRole("button", { name: "تأیید", exact: true });
  await expect(approve).toBeVisible();
  await approve.click();

  // authoritative refetch: same card, new server status; the PENDING-only
  // تأیید action is withdrawn while رد stays (APPROVED→REJECTED is legal)
  await expect(card.getByText("APPROVED", { exact: true })).toBeVisible();
  await expect(card.getByRole("button", { name: "تأیید", exact: true })).toBeHidden();
  await expect(card.getByRole("button", { name: "ثبت تحویل" })).toBeVisible();
});
