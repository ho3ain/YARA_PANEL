import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import DoctorScheduleEditorPage from "./DoctorScheduleEditorPage";
import { bookingApi } from "../../api/bookingApi";

jest.mock("../../api/bookingApi", () => ({
  bookingApi: {
    getProviderServices: jest.fn(),
    listDiscountRules: jest.fn(),
    getWeeklySchedule: jest.fn(),
    listDelegatedStaff: jest.fn(),
    listProviderWaitlist: jest.fn(),
    getProviderAnalytics: jest.fn(),
    updateWeeklySchedule: jest.fn(),
    generateSlots: jest.fn(),
    previewConflicts: jest.fn(),
    setDailyOverride: jest.fn(),
    delegateStaff: jest.fn(),
    createDiscountRule: jest.fn(),
    toggleDiscountRule: jest.fn(),
    deleteDiscountRule: jest.fn(),
  },
}));

const PROVIDER_ID = "11111111-1111-1111-1111-111111111111";
const DOCTOR = aPharmacistUser({ user_id: PROVIDER_ID, role: "doctor" });

beforeEach(() => {
  jest.clearAllMocks();
  bookingApi.getProviderServices.mockResolvedValue([
    {
      service_type_key: "in_person_visit",
      title: "In-person visit",
      duration_minutes: 30,
    },
    {
      service_type_key: "video_consultation",
      title: "Video consultation",
      duration_minutes: 20,
    },
  ]);
  bookingApi.listDiscountRules.mockResolvedValue({ items: [] });
  bookingApi.getWeeklySchedule.mockResolvedValue({ windows: [] });
  bookingApi.listDelegatedStaff.mockResolvedValue([]);
  bookingApi.listProviderWaitlist.mockResolvedValue([]);
  bookingApi.getProviderAnalytics.mockResolvedValue(null);
  bookingApi.generateSlots.mockResolvedValue({ generated: 1, slots: [] });
});

test("generates slots with the selected service and policy-owned duration", async () => {
  renderWithAuth(<DoctorScheduleEditorPage />, { user: DOCTOR });
  await userEvent.click(screen.getByRole("tab", { name: /قواعد اسلات/ }));

  const serviceSelect = screen.getByLabelText("خدمت مورد تأیید برای تولید اسلات");
  await waitFor(() => expect(serviceSelect).toBeEnabled());
  await userEvent.selectOptions(serviceSelect, "video_consultation");
  const generateButton = screen.getByRole("button", {
    name: "تولید و انتشار تقویم نوبت‌ها",
  });
  await waitFor(() => expect(generateButton).toBeEnabled());
  await userEvent.click(generateButton);

  await waitFor(() =>
    expect(bookingApi.generateSlots).toHaveBeenCalledWith(PROVIDER_ID, {
      days: 30,
      service_type_key: "video_consultation",
    }),
  );
  expect(bookingApi.generateSlots.mock.calls[0][1]).not.toHaveProperty(
    "duration_minutes",
  );
});
