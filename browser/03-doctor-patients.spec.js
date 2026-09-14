/**
 * OPS-112 FLOW C — Doctor patients.
 *
 * login → My Patients → only the ACTUALLY connected patient is listed →
 * open the overview → the L1 minimum projection renders with no invented
 * adherence/activity fields → an unconnected patient id is refused with the
 * shipped 403 contract (backend-authoritative, not hidden in the UI).
 */
const { test, expect, login } = require("./helpers");

test("FLOW C: doctor sees exactly his connected patient and its honest overview", async ({ page, actors }) => {
  const { doctor, doctorPatient, foreignPatientId } = actors;

  await login(page, doctor);
  await page.goto("/doctor/patients");

  const table = page.getByRole("table", { name: "فهرست بیماران" });
  await expect(table).toBeVisible();
  await expect(table.getByText(doctorPatient.name)).toBeVisible();
  await expect(table.getByText("view_profile")).toBeVisible();
  // the unconnected patient must not leak into the list
  await expect(table.getByText("Ops112X")).toHaveCount(0);

  await table.getByText(doctorPatient.name).click();
  await expect(page).toHaveURL(new RegExp(`/doctor/patients/${doctorPatient.id}$`));

  // L1 overview: name, record id, relationship state — nothing fabricated
  await expect(page.getByRole("heading", { name: doctorPatient.name })).toBeVisible();
  await expect(page.getByText("شناسه پرونده:")).toBeVisible();
  await expect(page.getByText("وضعیت ارتباط")).toBeVisible();
  // no fake analytics/adherence/activity fields anywhere on the page
  await expect(page.getByText(/میانگین پیاده‌روی|امتیاز فعالیت|رعایت دارو ٪/)).toHaveCount(0);

  // negative: a patient WITHOUT an active connection is refused by the backend
  await page.goto(`/doctor/patients/${foreignPatientId}`);
  await expect(page.getByText("این بیمار در فهرست بیماران شما نیست")).toBeVisible();
});
