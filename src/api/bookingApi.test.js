import { bookingApi } from "./bookingApi";
import { request, serializeQuery } from "./http";
import { ENDPOINTS } from "./endpoints";

// Mock the same request boundary used by the application.  Mocking client.js
// instead would only work indirectly through http.js and would not pin the
// query/serializer contract at the booking API seam.
jest.mock("./http", () => {
  const actual = jest.requireActual("./http");
  return { ...actual, request: jest.fn() };
});

describe("PANEL booking operations API contract", () => {
  beforeEach(() => {
    request.mockResolvedValue({ data: { items: [], total: 0 } });
  });

  it("sends ops booking filters through the canonical request layer", async () => {
    await bookingApi.listOpsBookings({ status: "HELD", limit: 100 });

    expect(request).toHaveBeenCalledWith(ENDPOINTS.booking.opsBookings, {
      query: { status: "HELD", limit: 100 },
      paramsSerializer: serializeQuery,
    });
  });

  it("preserves provider and pagination filters for doctor operations", async () => {
    await bookingApi.listOpsBookings({
      provider_user_id: "provider-1",
      limit: 25,
      offset: 50,
    });

    expect(request).toHaveBeenCalledWith(
      ENDPOINTS.booking.opsBookings,
      expect.objectContaining({
        query: {
          provider_user_id: "provider-1",
          limit: 25,
          offset: 50,
        },
        paramsSerializer: serializeQuery,
      }),
    );
  });

  it("passes transaction search, status, gateway, and pagination filters", async () => {
    await bookingApi.listOpsTransactions({
      status: "PARTIALLY_REFUNDED",
      gateway: "wallet",
      search: "BK-2026-1",
      limit: 50,
      offset: 100,
    });

    expect(request).toHaveBeenCalledWith(ENDPOINTS.booking.opsTransactions, {
      query: {
        status: "PARTIALLY_REFUNDED",
        gateway: "wallet",
        search: "BK-2026-1",
        limit: 50,
        offset: 100,
      },
      paramsSerializer: serializeQuery,
    });
  });

  it("serializes repeatable arrays without axios bracket keys and drops empty values", () => {
    expect(
      serializeQuery({
        status: ["HELD", "CONFIRMED"],
        search: "",
        limit: 100,
        offset: 0,
      }),
    ).toBe("status=HELD&status=CONFIRMED&limit=100&offset=0");
  });
});
