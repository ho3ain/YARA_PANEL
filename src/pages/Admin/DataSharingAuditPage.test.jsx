import { screen } from "@testing-library/react";

import { renderWithAuth, aPharmacistUser } from "../../testUtils/renderWithAuth";
import DataSharingAuditPage from "./DataSharingAuditPage";
import * as api from "../../api/dataSharingApi";

jest.mock("../../api/dataSharingApi");

beforeEach(() => {
  jest.clearAllMocks();
  api.listDataSharingAudit.mockResolvedValue([
    {
      log_id: "log-1",
      case_id: "case-1",
      action: "GRANT_REVOKED",
      data_type: "MEDICATION_ADHERENCE",
      decision: "DENY",
      actor_role: "patient",
      actor_user_id: "u-1",
      reason: "Revoked immediately by patient",
      created_at: "2026-11-12T10:00:00Z",
    },
  ]);
});

it("renders immutable data sharing decisions (ALLOW / DENY)", async () => {
  renderWithAuth(<DataSharingAuditPage />, {
    user: aPharmacistUser({ role: "admin", permissions: ["data_sharing.governance.read"] }),
  });
  expect(await screen.findByText("GRANT_REVOKED")).toBeInTheDocument();
  expect(screen.getByText("DENY")).toBeInTheDocument();
});

it("blocks access without data_sharing.governance.read permission", () => {
  renderWithAuth(<DataSharingAuditPage />, {
    user: aPharmacistUser({ role: "admin", permissions: [] }),
  });
  expect(screen.getByText(/مجوز مشاهده ممیزی اشتراک‌گذاری داده بالینی را ندارید/)).toBeInTheDocument();
  expect(api.listDataSharingAudit).not.toHaveBeenCalled();
});
