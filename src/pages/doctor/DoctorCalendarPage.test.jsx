import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import DoctorCalendarPage from "./DoctorCalendarPage";
import { bookingApi } from "../../api/bookingApi";

jest.mock("../../api/bookingApi", () => ({
  bookingApi: {
    listAccessibleProviders: jest.fn(),
    listProviderLocations: jest.fn(),
    getProviderServices: jest.fn(),
    listProviderMine: jest.fn(),
    listOpsBookings: jest.fn(),
    listAvailability: jest.fn(),
    getWeeklySchedule: jest.fn(),
    confirmBooking: jest.fn(),
    recordAttendance: jest.fn(),
    cancelBooking: jest.fn(),
    rescheduleBooking: jest.fn(),
    createDirectBooking: jest.fn(),
  },
}));

const PROVIDER_ID = "11111111-1111-1111-1111-111111111111";
const PATIENT_ID = "22222222-2222-2222-2222-222222222222";
const DOCTOR = aPharmacistUser({ user_id: PROVIDER_ID, role: "doctor" });

const bookings = [
  {
    booking_id: "bk-known",
    booking_number: "BK-KNOWN",
    status: "CONFIRMED",
    location_id: "loc-1",
    service_type_key: "in_person_visit",
    patient_user_id: PATIENT_ID,
    provider_user_id: PROVIDER_ID,
    created_at: "2026-12-29T10:00:00.000Z",
  },
  {
    booking_id: "bk-other",
    booking_number: "BK-OTHER",
    status: "CONFIRMED",
    location_id: "loc-2",
    service_type_key: "in_person_visit",
    patient_user_id: PATIENT_ID,
    provider_user_id: PROVIDER_ID,
    created_at: "2026-12-29T10:00:00.000Z",
  },
  {
    booking_id: "bk-unknown",
    booking_number: "BK-UNKNOWN",
    status: "CONFIRMED",
    location_id: null,
    service_type_key: "in_person_visit",
    patient_user_id: PATIENT_ID,
    provider_user_id: PROVIDER_ID,
    created_at: "2026-12-29T10:00:00.000Z",
  },
];

beforeEach(() => {
  jest.clearAllMocks();
  bookingApi.listAccessibleProviders.mockResolvedValue([]);
  bookingApi.listProviderLocations.mockResolvedValue([
    { location_id: "loc-1", title: "Clinic One", city: "Tehran" },
    { location_id: "loc-2", title: "Clinic Two", city: "Shiraz" },
  ]);
  bookingApi.getProviderServices.mockResolvedValue([
    {
      service_type_key: "in_person_visit",
      title: "In-person visit",
      duration_minutes: 30,
      price_amount_minor: 100000,
    },
  ]);
  bookingApi.listProviderMine.mockResolvedValue(bookings);
  bookingApi.listOpsBookings.mockResolvedValue({ items: bookings, total: bookings.length });
  bookingApi.listAvailability.mockResolvedValue([
    {
      slot_id: "slot-1",
      location_id: "loc-1",
      display_starts_at: "2026-12-30T10:00:00.000Z",
      remaining_capacity: 1,
    },
  ]);
  bookingApi.getWeeklySchedule.mockResolvedValue({ windows: [] });
  bookingApi.createDirectBooking.mockResolvedValue({ booking_id: "bk-new" });
  bookingApi.rescheduleBooking.mockResolvedValue({ booking_id: "bk-known" });
});

function renderCalendar() {
  const result = renderWithAuth(<DoctorCalendarPage />, { user: DOCTOR });
  return { ...result, container: result.baseElement };
}

test("uses the loaded database-backed service for availability", async () => {
  renderCalendar();
  await waitFor(() =>
    expect(bookingApi.listAvailability).toHaveBeenLastCalledWith(
      PROVIDER_ID,
      expect.objectContaining({ service_type_key: "in_person_visit" }),
    ),
  );
});

test("does not invent a service when the catalog response is malformed", async () => {
  bookingApi.getProviderServices.mockResolvedValue({ unexpected: true });
  renderCalendar();
  const newBookingButton = screen.getByRole("button", { name: /ثبت نوبت جدید/ });
  await waitFor(() => expect(bookingApi.getProviderServices).toHaveBeenCalled());
  await waitFor(() => expect(newBookingButton).toBeDisabled());
  expect(bookingApi.listAvailability).not.toHaveBeenCalledWith(
    PROVIDER_ID,
    expect.objectContaining({ service_type_key: "in_person_visit" }),
  );
});

test("filters bookings by a known location and excludes unknown locations", async () => {
  const { container } = renderCalendar();
  expect(await screen.findByText("BK-KNOWN")).toBeInTheDocument();
  expect(screen.getByText("BK-OTHER")).toBeInTheDocument();
  expect(screen.getByText("BK-UNKNOWN")).toBeInTheDocument();

  await userEvent.click(
    within(container).getByRole("combobox", { name: "محل خدمت / مطب" }),
  );
  await userEvent.click(await screen.findByRole("option", { name: /Clinic One/ }));

  await waitFor(() => expect(screen.queryByText("BK-OTHER")).not.toBeInTheDocument());
  expect(screen.getByText("BK-KNOWN")).toBeInTheDocument();
  expect(screen.queryByText("BK-UNKNOWN")).not.toBeInTheDocument();
});

test("reschedules with the existing booking service, not the direct-booking service", async () => {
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
  bookingApi.listProviderMine.mockResolvedValue([
    { ...bookings[0], service_type_key: "video_consultation" },
  ]);
  bookingApi.listAvailability.mockResolvedValue([
    {
      slot_id: "slot-1",
      location_id: "loc-1",
      location_title: "Clinic One",
      modality: "any",
      display_starts_at: "2026-12-30T10:00:00.000Z",
      remaining_capacity: 1,
      capacity_total: 1,
    },
    {
      slot_id: "slot-2",
      location_id: "loc-2",
      location_title: "Clinic Two",
      modality: "any",
      display_starts_at: "2026-12-30T11:00:00.000Z",
      remaining_capacity: 1,
      capacity_total: 1,
    },
    {
      slot_id: "slot-unknown",
      location_id: null,
      location_title: null,
      modality: "in_person",
      display_starts_at: "2026-12-30T12:00:00.000Z",
      remaining_capacity: 1,
      capacity_total: 1,
    },
  ]);
  renderCalendar();

  await userEvent.click(await screen.findByText("BK-KNOWN"));
  const detailsDialog = await screen.findByRole("dialog");
  await userEvent.click(
    within(detailsDialog).getByRole("button", { name: "جابه‌جایی نوبت" }),
  );
  const rescheduleDialog = screen
    .getByText("یک اسلات خالی جدید برای جابه‌جایی انتخاب کنید:")
    .closest('[role="dialog"]');
  await waitFor(() =>
    expect(bookingApi.listAvailability).toHaveBeenLastCalledWith(
      PROVIDER_ID,
      expect.objectContaining({ service_type_key: "video_consultation" }),
    ),
  );

  await userEvent.click(
    within(rescheduleDialog).getByRole("combobox", { name: "اسلات مقصد" }),
  );
  const clinicOneOption = await screen.findByRole("option", { name: /Clinic One/ });
  expect(screen.queryByRole("option", { name: /Clinic Two/ })).not.toBeInTheDocument();
  expect(screen.queryByRole("option", { name: /محل مراجعه نامشخص/ })).not.toBeInTheDocument();
  await userEvent.click(clinicOneOption);
  const confirmButton = within(rescheduleDialog).getByRole("button", {
    name: "تأیید جابه‌جایی",
  });
  await waitFor(() => expect(confirmButton).toBeEnabled());
  await userEvent.click(confirmButton);

  await waitFor(() =>
    expect(bookingApi.rescheduleBooking).toHaveBeenCalledWith("bk-known", {
      new_slot_id: "slot-1",
      reason: "جابه‌جایی نوبت توسط اپراتور",
    }),
  );
});

test("submits direct booking with the selected database-backed service", async () => {
  renderCalendar();
  const openButton = await screen.findByRole("button", { name: /ثبت نوبت جدید/ });
  await waitFor(() => expect(openButton).toBeEnabled());
  await userEvent.click(openButton);
  await userEvent.type(screen.getByLabelText("شناسه کاربری بیمار (UUID)"), PATIENT_ID);
  await userEvent.click(screen.getByRole("button", { name: "ثبت و تأیید نوبت" }));

  await waitFor(() =>
    expect(bookingApi.createDirectBooking).toHaveBeenCalledWith(
      expect.objectContaining({
        patient_user_id: PATIENT_ID,
        provider_user_id: PROVIDER_ID,
        service_type_key: "in_person_visit",
      }),
    ),
  );
});
