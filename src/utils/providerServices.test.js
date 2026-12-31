import { normalizeProviderServices } from "./providerServices";

test("accepts the backend approved catalog without requiring legacy fields", () => {
  expect(
    normalizeProviderServices([
      { service_type_key: "in_person_visit", title: "In-person visit" },
    ]),
  ).toEqual([
    expect.objectContaining({
      key: "in_person_visit",
      name: "In-person visit",
      service_type_key: "in_person_visit",
    }),
  ]);
});

test("only accepts explicitly approved legacy rows and rejects malformed data", () => {
  expect(
    normalizeProviderServices([
      { key: "approved", name: "Approved", active: true, approval_status: "product_approved" },
      { key: "inactive", active: false, approval_status: "product_approved" },
      { key: "pending", active: true, approval_status: "awaiting_product_approval" },
      { key: "missing-metadata" },
      { title: "No key" },
    ]),
  ).toEqual([
    expect.objectContaining({ key: "approved", name: "Approved" }),
  ]);
  expect(normalizeProviderServices({ unexpected: true })).toEqual([]);
});
