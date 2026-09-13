/**
 * OPS-071 — the refill-queue hook against the REAL backend envelope.
 *
 * The old queue bug: GET /pharmacist/refills returns
 * `{ pharmacy_id, data: [...] }`, but the hook did
 * `Array.isArray(res.data) ? res.data : []` — an object is never an array,
 * so the queue rendered EMPTY even with rows on the server. This test runs
 * the REAL hook (real React Query, real AuthContext shape) with only the
 * transport mocked, and pins the unwrap. If someone reshapes the backend
 * envelope, this fails before any pharmacist sees an empty queue.
 */
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";

import { AuthContext } from "../../context/AuthContext";
import * as refillApi from "../refillApi";
import * as hooks from "../hooks";

const ENVELOPE = {
  pharmacy_id: "11111111-2222-3333-4444-555555555555",
  data: [
    { id: "r-9", status: "PENDING", created_at: "2026-09-05T00:00:00Z" },
    { id: "r-8", status: "APPROVED", created_at: "2026-09-04T00:00:00Z" },
  ],
};

function renderRefillsHook(status) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const mockAuth = {
    user: { user_id: "u-1", role: "pharmacist" },
    loading: false,
    loginUser: jest.fn(),
    logout: jest.fn(),
    loadUser: jest.fn(),
  };
  const wrapper = ({ children }) =>
    React.createElement(
      QueryClientProvider,
      { client },
      React.createElement(AuthContext.Provider, { value: mockAuth }, children),
    );
  return renderHook(() => hooks.usePharmacistRefills(status), { wrapper });
}

describe("usePharmacistRefills — the {pharmacy_id, data} envelope unwrap", () => {
  afterEach(() => jest.restoreAllMocks());

  it("unwraps envelope.data (the queue is no longer always empty)", async () => {
    // transport resolves an AXIOS response; the body sits at .data
    const spy = jest
      .spyOn(refillApi, "getRefillRequests")
      .mockResolvedValue({ data: ENVELOPE });

    const { result } = renderRefillsHook("PENDING");

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(spy).toHaveBeenCalledWith({ status: "PENDING" });
    expect(result.current.data).toEqual(ENVELOPE.data);
    expect(result.current.data).toHaveLength(2);
  });

  it("the ALL tab sends no status filter (the backend decides what ALL means)", async () => {
    const spy = jest
      .spyOn(refillApi, "getRefillRequests")
      .mockResolvedValue({ data: ENVELOPE });

    const { result } = renderRefillsHook("ALL");

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(spy).toHaveBeenCalledWith({});
    expect(result.current.data).toHaveLength(2);
  });

  it("an unexpected envelope is truthful emptiness — never a reshaped guess", async () => {
    jest
      .spyOn(refillApi, "getRefillRequests")
      .mockResolvedValue({ data: { unexpected: true } });

    const { result } = renderRefillsHook("ALL");

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([]);
  });
});
