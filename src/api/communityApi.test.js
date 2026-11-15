import { communityApi } from "./communityApi";
import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

jest.mock("./http", () => {
  const actual = jest.requireActual("./http");
  return {
    ...actual,
    request: jest.fn(),
  };
});

describe("communityApi (PANEL)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    request.mockResolvedValue({ data: { data: {} } });
  });

  describe("Community Applications & Lifecycle", () => {
    it("lists pending applications", async () => {
      await communityApi.listPendingApplications({ limit: 10 });
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.community.applications,
        { query: { limit: 10 } },
      );
    });

    it("reviews community application", async () => {
      await communityApi.reviewCommunity("00000000-0000-0000-0000-000000000001", {
        decision: "APPROVE",
      });
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.community.review,
        {
          params: { communityId: "00000000-0000-0000-0000-000000000001" },
          data: { decision: "APPROVE" },
        },
      );
    });

    it("lists all communities", async () => {
      await communityApi.listAllCommunities({ status: "ACTIVE" });
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.community.all,
        { query: { status: "ACTIVE" } },
      );
    });

    it("suspends community", async () => {
      await communityApi.suspendCommunity("00000000-0000-0000-0000-000000000001", {
        reason: "Policy violation",
      });
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.community.suspend,
        {
          params: { communityId: "00000000-0000-0000-0000-000000000001" },
          data: { reason: "Policy violation" },
        },
      );
    });

    it("restores community", async () => {
      await communityApi.restoreCommunity("00000000-0000-0000-0000-000000000001");
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.community.restore,
        {
          params: { communityId: "00000000-0000-0000-0000-000000000001" },
        },
      );
    });
  });

  describe("Reports & Appeals", () => {
    it("lists reports", async () => {
      await communityApi.listAllReports({ status: "SUBMITTED" });
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.community.reports,
        { query: { status: "SUBMITTED" } },
      );
    });

    it("resolves report", async () => {
      await communityApi.resolveReport("00000000-0000-0000-0000-000000000001", {
        status: "ACTIONED",
        resolution_reason: "Removed violating content",
      });
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.community.resolveReport,
        {
          params: { reportId: "00000000-0000-0000-0000-000000000001" },
          data: { status: "ACTIONED", resolution_reason: "Removed violating content" },
        },
      );
    });

    it("lists moderation actions", async () => {
      await communityApi.listModerationActions();
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.community.moderationActions,
        { query: undefined },
      );
    });

    it("lists appeals", async () => {
      await communityApi.listAppeals({ status: "SUBMITTED" });
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.community.appeals,
        { query: { status: "SUBMITTED" } },
      );
    });

    it("reviews appeal", async () => {
      await communityApi.reviewAppeal("00000000-0000-0000-0000-000000000001", {
        decision: "ACCEPTED",
        decision_reason: "Approved after clinical board review",
      });
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.community.reviewAppeal,
        {
          params: { appealId: "00000000-0000-0000-0000-000000000001" },
          data: { decision: "ACCEPTED", decision_reason: "Approved after clinical board review" },
        },
      );
    });
  });
});
