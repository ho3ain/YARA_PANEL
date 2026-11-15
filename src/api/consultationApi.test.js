import api from "./client";
import { consultationApi } from "./consultationApi";

jest.mock("./client", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

describe("consultationApi", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.get.mockResolvedValue({ data: { data: {} } });
    api.post.mockResolvedValue({ data: { data: {} } });
  });

  describe("Clinical Records", () => {
    it("creates clinical record", async () => {
      await consultationApi.createClinicalRecord({
        service_case_id: "00000000-0000-0000-0000-000000000001",
      });
      expect(api.post).toHaveBeenCalledWith(
        "/consultation/clinical-records",
        expect.objectContaining({
          service_case_id: "00000000-0000-0000-0000-000000000001",
        }),
      );
    });

    it("gets clinical record", async () => {
      await consultationApi.getClinicalRecord("00000000-0000-0000-0000-000000000001");
      expect(api.get).toHaveBeenCalledWith(
        "/consultation/clinical-records/00000000-0000-0000-0000-000000000001",
      );
    });
  });

  describe("Communication", () => {
    it("sends message", async () => {
      await consultationApi.sendMessage("00000000-0000-0000-0000-000000000001", {
        content: "Hello",
      });
      expect(api.post).toHaveBeenCalledWith(
        "/consultation/conversations/00000000-0000-0000-0000-000000000001/messages",
        { content: "Hello" },
      );
    });
  });

  describe("Call Sessions", () => {
    it("creates call", async () => {
      await consultationApi.createCall({
        service_case_id: "00000000-0000-0000-0000-000000000001",
        call_type: "VIDEO",
      });
      expect(api.post).toHaveBeenCalledWith(
        "/consultation/calls",
        expect.objectContaining({ call_type: "VIDEO" }),
      );
    });
  });

  describe("Referrals", () => {
    it("creates referral", async () => {
      await consultationApi.createReferral({
        case_id: "00000000-0000-0000-0000-000000000001",
        target_domain: "cardiology",
      });
      expect(api.post).toHaveBeenCalledWith(
        "/consultation/referrals",
        expect.objectContaining({ target_domain: "cardiology" }),
      );
    });
  });

  describe("Follow-ups", () => {
    it("creates follow-up", async () => {
      await consultationApi.createFollowUp({
        service_case_id: "00000000-0000-0000-0000-000000000001",
        follow_up_type: "RECOMMENDATION",
      });
      expect(api.post).toHaveBeenCalledWith(
        "/consultation/follow-ups",
        expect.objectContaining({ follow_up_type: "RECOMMENDATION" }),
      );
    });
  });

  describe("Session Lifecycle", () => {
    it("starts session", async () => {
      await consultationApi.startSession("00000000-0000-0000-0000-000000000001");
      expect(api.post).toHaveBeenCalledWith(
        "/consultation/sessions/00000000-0000-0000-0000-000000000001/start",
      );
    });

    it("ends session", async () => {
      await consultationApi.endSession("00000000-0000-0000-0000-000000000001", "Completed");
      expect(api.post).toHaveBeenCalledWith(
        "/consultation/sessions/00000000-0000-0000-0000-000000000001/end",
        { reason: "Completed" },
      );
    });
  });

  describe("Attachments", () => {
    it("uploads attachment", async () => {
      await consultationApi.uploadAttachment({
        case_id: "00000000-0000-0000-0000-000000000001",
        file_name: "test.pdf",
        declared_mime_type: "application/pdf",
        size_bytes: 1024,
        file_content_base64: "base64",
      });
      expect(api.post).toHaveBeenCalledWith(
        "/consultation/attachments/upload",
        expect.objectContaining({ file_name: "test.pdf" }),
      );
    });
  });

  describe("Consent", () => {
    it("creates consent", async () => {
      await consultationApi.createConsent({
        case_id: "00000000-0000-0000-0000-000000000001",
        purpose: "referral_transfer",
      });
      expect(api.post).toHaveBeenCalledWith(
        "/consultation/consents",
        expect.objectContaining({ purpose: "referral_transfer" }),
      );
    });
  });
});
