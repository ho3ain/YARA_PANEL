import { consultationApi } from "./consultationApi";
import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

jest.mock("./http", () => {
  const actual = jest.requireActual("./http");
  return {
    ...actual,
    request: jest.fn(),
  };
});

describe("consultationApi", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    request.mockResolvedValue({ data: { data: {} } });
  });

  describe("Clinical Records", () => {
    it("creates clinical record", async () => {
      await consultationApi.createClinicalRecord({
        service_case_id: "00000000-0000-0000-0000-000000000001",
      });
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.consultation.createClinicalRecord,
        expect.objectContaining({
          data: { service_case_id: "00000000-0000-0000-0000-000000000001" },
        }),
      );
    });

    it("gets clinical record", async () => {
      await consultationApi.getClinicalRecord("00000000-0000-0000-0000-000000000001");
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.consultation.clinicalRecordDetail,
        { params: { recordId: "00000000-0000-0000-0000-000000000001" } },
      );
    });
  });

  describe("Communication", () => {
    it("sends message", async () => {
      await consultationApi.sendMessage("00000000-0000-0000-0000-000000000001", {
        content: "Hello",
      });
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.consultation.sendMessage,
        {
          params: { conversationId: "00000000-0000-0000-0000-000000000001" },
          data: { content: "Hello" },
        },
      );
    });
  });

  describe("Call Sessions", () => {
    it("creates call", async () => {
      await consultationApi.createCall({
        service_case_id: "00000000-0000-0000-0000-000000000001",
        call_type: "VIDEO",
      });
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.consultation.createCall,
        expect.objectContaining({ data: { service_case_id: "00000000-0000-0000-0000-000000000001", call_type: "VIDEO" } }),
      );
    });
  });

  describe("Referrals", () => {
    it("creates referral", async () => {
      await consultationApi.createReferral({
        case_id: "00000000-0000-0000-0000-000000000001",
        target_domain: "cardiology",
      });
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.consultation.createReferral,
        expect.objectContaining({ data: { case_id: "00000000-0000-0000-0000-000000000001", target_domain: "cardiology" } }),
      );
    });
  });

  describe("Follow-ups", () => {
    it("creates follow-up", async () => {
      await consultationApi.createFollowUp({
        service_case_id: "00000000-0000-0000-0000-000000000001",
        follow_up_type: "RECOMMENDATION",
      });
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.consultation.createFollowUp,
        expect.objectContaining({ data: { service_case_id: "00000000-0000-0000-0000-000000000001", follow_up_type: "RECOMMENDATION" } }),
      );
    });
  });

  describe("Session Lifecycle", () => {
    it("starts session", async () => {
      await consultationApi.startSession("00000000-0000-0000-0000-000000000001");
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.consultation.startSession,
        { params: { serviceCaseId: "00000000-0000-0000-0000-000000000001" } },
      );
    });

    it("ends session", async () => {
      await consultationApi.endSession("00000000-0000-0000-0000-000000000001", "Completed");
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.consultation.endSession,
        {
          params: { serviceCaseId: "00000000-0000-0000-0000-000000000001" },
          data: { reason: "Completed" },
        },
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
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.consultation.uploadAttachment,
        expect.objectContaining({
          data: {
            case_id: "00000000-0000-0000-0000-000000000001",
            file_name: "test.pdf",
            declared_mime_type: "application/pdf",
            size_bytes: 1024,
            file_content_base64: "base64",
          },
        }),
      );
    });
  });

  describe("Consent", () => {
    it("creates consent", async () => {
      await consultationApi.createConsent({
        case_id: "00000000-0000-0000-0000-000000000001",
        purpose: "referral_transfer",
      });
      expect(request).toHaveBeenCalledWith(
        ENDPOINTS.consultation.createConsent,
        expect.objectContaining({
          data: {
            case_id: "00000000-0000-0000-0000-000000000001",
            purpose: "referral_transfer",
          },
        }),
      );
    });
  });
});
