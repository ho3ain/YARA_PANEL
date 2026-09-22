import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import AdminVerificationQueuePage from "./AdminVerificationQueuePage";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as adminApi from "../../api/adminApi";

jest.mock("../../api/adminApi");
jest.mock("../../api/hooks", () => {
  const actual = jest.requireActual("../../api/hooks");
  return { ...actual, useAdminVerificationQueue: jest.fn() };
});

const { useAdminVerificationQueue } = require("../../api/hooks");

const anAdmin = () => aPharmacistUser({ role: "admin", permissions: ["org.verify"] });

const QUEUE = {
  total: 1,
  items: [
    {
      entity_type: "pharmacy",
      entity_id: "p-1",
      name: "داروخانه نیک",
      verification_status: "PENDING",
    },
  ],
};

const queueReturn = (data = QUEUE) => ({
  data,
  isPending: false,
  isError: false,
  isFetching: false,
  refetch: jest.fn().mockResolvedValue(),
});

describe("AdminVerificationQueuePage (OPS-034 — audited decisions)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAdminVerificationQueue.mockReturnValue(queueReturn());
  });

  it("ADM-017: renders the Type filter (همه / پزشک / داروخانه) and passes it to the real query hook", async () => {
    renderWithAuth(<AdminVerificationQueuePage />, { user: anAdmin() });

    // Default: the hook is called without a type (all kinds).
    expect(useAdminVerificationQueue).toHaveBeenLastCalledWith("PENDING", undefined);

    // Open the Type select and choose داروخانه (pharmacy).
    const typeSelect = await screen.findByLabelText("نوع");
    await userEvent.click(typeSelect);
    await userEvent.click(await screen.findByRole("option", { name: "داروخانه" }));

    // The REAL hook is re-invoked with the server-side entity_type param.
    await waitFor(() =>
      expect(useAdminVerificationQueue).toHaveBeenLastCalledWith("PENDING", "pharmacy"),
    );

    // And پزشک narrows to doctor the same way.
    await userEvent.click(typeSelect);
    await userEvent.click(await screen.findByRole("option", { name: "پزشک" }));
    await waitFor(() =>
      expect(useAdminVerificationQueue).toHaveBeenLastCalledWith("PENDING", "doctor"),
    );
  });

  it("lists real PENDING cases with approve/reject actions", async () => {
    renderWithAuth(<AdminVerificationQueuePage />, { user: anAdmin() });

    expect(await screen.findByText("داروخانه نیک")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "تأیید" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "رد" })).toBeInTheDocument();
  });

  it("reject requires a written reason — the button stays disabled until a note exists", async () => {
    renderWithAuth(<AdminVerificationQueuePage />, { user: anAdmin() });

    await userEvent.click(await screen.findByRole("button", { name: "رد" }));
    const confirm = screen.getByRole("button", { name: "رد با ذکر دلیل" });
    expect(confirm).toBeDisabled();

    await userEvent.type(screen.getByLabelText("یادداشت / دلیل"), "مجوز منقضی شده است");
    expect(confirm).toBeEnabled();

    await userEvent.click(confirm);
    await waitFor(() =>
      expect(adminApi.decideAdminVerification).toHaveBeenCalledWith(
        "pharmacy",
        "p-1",
        "REJECTED",
        "مجوز منقضی شده است",
      ),
    );
  });

  it("approve sends the optional note and refreshes the queue", async () => {
    renderWithAuth(<AdminVerificationQueuePage />, { user: anAdmin() });

    await userEvent.click(await screen.findByRole("button", { name: "تأیید" }));
    await userEvent.click(screen.getByRole("button", { name: "تأیید نهایی" }));

    await waitFor(() =>
      expect(adminApi.decideAdminVerification).toHaveBeenCalledWith(
        "pharmacy",
        "p-1",
        "APPROVED",
        "",
      ),
    );
    expect(
      await screen.findByText(/تأیید شد/),
    ).toBeInTheDocument();
  });

  it("a failed decision (e.g. 400/403) is reported truthfully, never swallowed", async () => {
    adminApi.decideAdminVerification.mockRejectedValue(
      Object.assign(new Error("denied"), { status: 403, code: "PERMISSION_DENIED" }),
    );
    renderWithAuth(<AdminVerificationQueuePage />, { user: anAdmin() });

    await userEvent.click(await screen.findByRole("button", { name: "تأیید" }));
    await userEvent.click(screen.getByRole("button", { name: "تأیید نهایی" }));

    expect(
      await screen.findByText("ثبت تصمیم ناموفق بود؛ لطفاً دوباره تلاش کنید."),
    ).toBeInTheDocument();
  });
});
