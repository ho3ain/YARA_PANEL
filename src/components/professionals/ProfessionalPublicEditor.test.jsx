import { screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ProfessionalPublicEditor from "./ProfessionalPublicEditor";
import {
  aPharmacistUser,
  renderWithAuth,
} from "../../testUtils/renderWithAuth";
import * as api from "../../api/professionalPublicApi";
jest.mock("../../api/professionalPublicApi");
const BASE = {
  id: "public-id",
  role: "pharmacist",
  display_name: "داروساز آزمایشی",
  license_number: "QA-123",
  revision: 2,
  published: false,
  can_publish: true,
  headline: "",
  about: "",
  city: "",
  practice_address: "",
  specialties: [],
  skills: [],
  languages: [],
  experience: [],
  education: [],
  awards: [],
  previews: {},
};
const renderEditor = () =>
  renderWithAuth(<ProfessionalPublicEditor />, { user: aPharmacistUser() });
beforeEach(() => {
  jest.resetAllMocks();
  api.getMyPublicProfessional.mockResolvedValue({ ...BASE });
});

it("loads owner-only content and sends only the explicit presentation fields", async () => {
  api.saveMyPublicProfessional.mockImplementation(async (draft) => ({
    ...BASE,
    ...draft,
    revision: 3,
  }));
  renderEditor();
  await userEvent.type(
    await screen.findByLabelText("عنوان حرفه‌ای عمومی"),
    "داروساز بالینی",
  );
  await userEvent.type(
    screen.getByLabelText("حوزه‌های فعالیت"),
    "دارودرمانی، قلب",
  );
  await userEvent.type(screen.getByLabelText("مهارت‌ها"), "آموزش بیمار");
  await userEvent.click(screen.getByLabelText(/پروفایل من به‌صورت عمومی/));
  await userEvent.click(
    screen.getByRole("button", { name: "ذخیرهٔ پروفایل عمومی" }),
  );
  expect(
    await screen.findByText("اطلاعات پروفایل عمومی ذخیره شد."),
  ).toBeInTheDocument();
  expect(api.saveMyPublicProfessional).toHaveBeenCalledWith(
    expect.objectContaining({
      revision: 2,
      headline: "داروساز بالینی",
      specialties: ["دارودرمانی", "قلب"],
      skills: ["آموزش بیمار"],
      published: true,
    }),
  );
  expect(api.saveMyPublicProfessional.mock.calls[0][0]).not.toHaveProperty(
    "user_id",
  );
  expect(api.saveMyPublicProfessional.mock.calls[0][0]).not.toHaveProperty(
    "identity_verified",
  );
});
it("disables publication for an unverified identity but allows a draft", async () => {
  api.getMyPublicProfessional.mockResolvedValue({
    ...BASE,
    can_publish: false,
  });
  renderEditor();
  expect(
    await screen.findByLabelText(/پروفایل من به‌صورت عمومی/),
  ).toBeDisabled();
  expect(
    screen.getByRole("button", { name: "ذخیرهٔ پروفایل عمومی" }),
  ).toBeEnabled();
});
it("uploads actual files with an expected revision, preserving unsaved text edits", async () => {
  api.uploadProfessionalImage.mockResolvedValue({
    ...BASE,
    revision: 3,
    previews: { avatar: "data:image/webp;base64,UklGRg==" },
  });
  api.saveMyPublicProfessional.mockResolvedValue({
    ...BASE,
    revision: 4,
    about: "متن ذخیره‌نشده",
  });
  renderEditor();
  await userEvent.type(
    await screen.findByLabelText("دربارهٔ من"),
    "متن ذخیره‌نشده",
  );
  const file = new File(["jpeg-bytes"], "test.jpg", { type: "image/jpeg" });
  fireEvent.change(screen.getByLabelText("فایل عکس پروفایل"), {
    target: { files: [file] },
  });
  await waitFor(() =>
    expect(api.uploadProfessionalImage).toHaveBeenCalledWith("avatar", file, 2),
  );
  await screen.findByText(/تصویر ذخیره شد/);
  expect(screen.getByLabelText("دربارهٔ من")).toHaveValue("متن ذخیره‌نشده");
  await userEvent.click(
    screen.getByRole("button", { name: "ذخیرهٔ پروفایل عمومی" }),
  );
  expect(api.saveMyPublicProfessional).toHaveBeenCalledWith(
    expect.objectContaining({ revision: 3, about: "متن ذخیره‌نشده" }),
  );
});
it("deletes saved banner bytes through the real API, never just hiding the preview", async () => {
  api.getMyPublicProfessional.mockResolvedValue({
    ...BASE,
    previews: { banner: "data:image/webp;base64,UklGRg==" },
  });
  api.removeProfessionalImage.mockResolvedValue({ ...BASE, revision: 3 });
  renderEditor();
  await userEvent.click(await screen.findByRole("button", { name: "حذف بنر" }));
  await waitFor(() =>
    expect(api.removeProfessionalImage).toHaveBeenCalledWith("banner", 2),
  );
  await screen.findByText(/تصویر ذخیره شد/);
  expect(screen.queryByAltText("بنر فعلی")).toBeNull();
});
it("rejects unsupported files before network access and does not display fake success", async () => {
  renderEditor();
  await screen.findByLabelText("دربارهٔ من");
  fireEvent.change(screen.getByLabelText("فایل بنر"), {
    target: { files: [new File(["svg"], "x.svg", { type: "image/svg+xml" })] },
  });
  expect(
    await screen.findByText(/یک تصویر JPG، PNG یا WebP/),
  ).toBeInTheDocument();
  expect(api.uploadProfessionalImage).not.toHaveBeenCalled();
  expect(screen.queryByText(/تصویر ذخیره شد/)).toBeNull();
});
it("preserves edits on failed save, exposes a conflict reload and never reports success", async () => {
  api.saveMyPublicProfessional.mockRejectedValue({ status: 409 });
  renderEditor();
  await userEvent.type(
    await screen.findByLabelText("عنوان حرفه‌ای عمومی"),
    "تغییر محلی",
  );
  await userEvent.click(
    screen.getByRole("button", { name: "ذخیرهٔ پروفایل عمومی" }),
  );
  expect(
    await screen.findByRole("button", { name: "دریافت نسخهٔ جدید" }),
  ).toBeInTheDocument();
  expect(screen.getByLabelText("عنوان حرفه‌ای عمومی")).toHaveValue(
    "تغییر محلی",
  );
  expect(
    screen.getByRole("button", { name: "ذخیرهٔ پروفایل عمومی" }),
  ).toBeDisabled();
  expect(screen.queryByText("اطلاعات پروفایل عمومی ذخیره شد.")).toBeNull();
});
it("does not adopt a newer revision from a concurrent edit during image response", async () => {
  api.uploadProfessionalImage.mockResolvedValue({ ...BASE, revision: 5 });
  renderEditor();
  await screen.findByLabelText("دربارهٔ من");
  fireEvent.change(screen.getByLabelText("فایل بنر"), {
    target: { files: [new File(["a"], "x.png", { type: "image/png" })] },
  });
  expect(
    await screen.findByRole("button", { name: "دریافت نسخهٔ جدید" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "ذخیرهٔ پروفایل عمومی" }),
  ).toBeDisabled();
});
it("adds structured resume entries and previews them without requiring publication", async () => {
  renderEditor();
  await userEvent.click(
    await screen.findByRole("button", { name: "افزودن تحصیلات" }),
  );
  await userEvent.type(
    screen.getByLabelText("عنوان تحصیلات 1 *"),
    "دکترای داروسازی",
  );
  await userEvent.click(
    screen.getByRole("button", { name: "پیش‌نمایش پروفایل" }),
  );
  expect(await screen.findByRole("dialog")).toBeInTheDocument();
  expect(screen.getByText("دکترای داروسازی")).toBeInTheDocument();
  expect(api.saveMyPublicProfessional).not.toHaveBeenCalled();
});
it("shows a retry state, not an empty editable form, when the API fails", async () => {
  api.getMyPublicProfessional.mockRejectedValue({ status: 503 });
  renderEditor();
  expect(
    await screen.findByRole("button", { name: "تلاش مجدد" }),
  ).toBeInTheDocument();
  expect(screen.queryByLabelText("دربارهٔ من")).toBeNull();
});
