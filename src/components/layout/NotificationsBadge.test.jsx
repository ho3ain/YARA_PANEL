import { screen, waitFor } from "@testing-library/react";

import NotificationsBadge from "./NotificationsBadge";
import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import * as notificationApi from "../../api/notificationApi";

jest.mock("../../api/notificationApi");

describe("NotificationsBadge (real unread count only)", () => {
  it("no badge when the API fails — never a fabricated count", async () => {
    notificationApi.getUnreadCount.mockRejectedValue(new Error("down"));

    renderWithAuth(<NotificationsBadge />, { user: aPharmacistUser() });

    await waitFor(() =>
      expect(notificationApi.getUnreadCount).toHaveBeenCalled(),
    );
    expect(screen.queryByText("3")).not.toBeInTheDocument();
    expect(screen.queryByText("1")).not.toBeInTheDocument();
  });

  it("badge shows the real count when it is positive", async () => {
    notificationApi.getUnreadCount.mockResolvedValue({ data: { count: 4 } });

    renderWithAuth(<NotificationsBadge />, { user: aPharmacistUser() });

    expect(await screen.findByText("4")).toBeInTheDocument();
  });

  it("zero unread → no badge number", async () => {
    notificationApi.getUnreadCount.mockResolvedValue({ data: { count: 0 } });

    renderWithAuth(<NotificationsBadge />, { user: aPharmacistUser() });

    await waitFor(() =>
      expect(notificationApi.getUnreadCount).toHaveBeenCalled(),
    );
    expect(screen.queryByText("0")).not.toBeInTheDocument();
  });
});
