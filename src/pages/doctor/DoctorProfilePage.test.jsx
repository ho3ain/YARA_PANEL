import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import DoctorProfilePage from "./DoctorProfilePage";
import {
  renderWithAuth,
  aPharmacistUser,
} from "../../testUtils/renderWithAuth";
import * as doctorApi from "../../api/doctorApi";

jest.mock(
  "../../components/professionals/ProfessionalPublicEditor",
  () => () => <div data-testid="public-professional-editor" />,
);
jest.mock("../../api/doctorApi");

const aDoctor = () =>
  aPharmacistUser({ role: "doctor", permissions: ["doctor.profile.manage"] });

const PROFILE = {
  user_id: "u-1",
  first_name: "سارا",
  last_name: "احمدی",
  license_number: "MD-12345",
  verification_status: "APPROVED",
  verified_at: "2026-09-01T10:00:00Z",
  verified_note: null,
};

function mockProfile(payload = PROFILE, reject = null) {
  return jest
    .spyOn(doctorApi, "getDoctorProfile")
    .mockImplementation(() =>
      reject ? Promise.reject(reject) : Promise.resolve({ data: payload }),
    );
}

describe("DoctorProfilePage — OPS-080 (real profile, read-only verification)", () => {
  afterEach(() => jest.resetAllMocks());

  it("renders the REAL profile: names, license, and the verification state", async () => {
    const spy = mockProfile();

    renderWithAuth(<DoctorProfilePage />, { user: aDoctor() });

    expect(await screen.findByDisplayValue("سارا")).toBeInTheDocument();
    expect(screen.getByDisplayValue("MD-12345")).toBeInTheDocument();
    expect(screen.getByText("تأییدشده")).toBeInTheDocument();
    // the state comes from the ONE real GET (current-actor semantics)
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("verification is READ-ONLY: no edit affordance and saves NEVER carry verification fields", async () => {
    const updateSpy = jest
      .spyOn(doctorApi, "updateDoctorProfile")
      .mockResolvedValue({ data: PROFILE });
    mockProfile();

    renderWithAuth(<DoctorProfilePage />, { user: aDoctor() });

    // no affordance anywhere that could mutate verification
    expect(screen.queryByText(/تغییر وضعیت تأیید/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/وضعیت تأیید/)).not.toBeInTheDocument();

    await screen.findByDisplayValue("سارا");
    await userEvent.clear(screen.getByDisplayValue("سارا"));
    await userEvent.type(screen.getByDisplayValue(""), "نیما");
    await userEvent.click(
      screen.getByRole("button", { name: /ذخیرهٔ تغییرات/ }),
    );

    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(1));
    const payload = updateSpy.mock.calls[0][0];
    expect(payload.first_name).toBe("نیما");
    expect(payload.verification_status).toBeUndefined();
    expect(payload.verified_at).toBeUndefined();
  });

  it("the specialty mismatch is stated honestly — no fabricated specialty value", async () => {
    mockProfile();

    renderWithAuth(<DoctorProfilePage />, { user: aDoctor() });

    expect(
      await screen.findByTestId("public-professional-editor"),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(/تخصص/)).not.toBeInTheDocument();
  });

  it("a failed save surfaces an explicit error and the retry state stays honest", async () => {
    jest
      .spyOn(doctorApi, "updateDoctorProfile")
      .mockRejectedValue({ status: 500 });
    mockProfile();

    renderWithAuth(<DoctorProfilePage />, { user: aDoctor() });

    await screen.findByDisplayValue("سارا");
    await userEvent.click(
      screen.getByRole("button", { name: /ذخیرهٔ تغییرات/ }),
    );

    expect(
      await screen.findByText(/ذخیرهٔ پروفایل ناموفق بود/),
    ).toBeInTheDocument();
  });

  it("a 404 (no profile yet) shows the first-save guidance, not a fake profile", async () => {
    mockProfile(undefined, Object.assign(new Error("nf"), { status: 404 }));

    renderWithAuth(<DoctorProfilePage />, { user: aDoctor() });

    expect(
      await screen.findByText(/پروفایل پزشک هنوز ساخته نشده است/),
    ).toBeInTheDocument();
    expect(screen.queryByDisplayValue("سارا")).not.toBeInTheDocument();
  });

  it("a network error shows retry and no fabricated data", async () => {
    const spy = mockProfile(undefined, new Error("network"));

    renderWithAuth(<DoctorProfilePage />, { user: aDoctor() });

    expect(
      await screen.findByText(/دریافت پروفایل ناموفق بود/),
    ).toBeInTheDocument();
    expect(screen.queryByDisplayValue("MD-12345")).not.toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
