import {
  WORKSPACES,
  workspacesForRole,
  workspacesForUser,
  defaultWorkspacePath,
} from "./access";

/**
 * SUPER-ADMIN FOUNDATION — the workspace reachability model.
 *
 * These are UX/routing facts only (the backend stays the sole authority), but
 * they must be exact: super_admin reaches all four REAL workspaces, no role
 * reaches an invented one, and the server-provided `workspaces` list from
 * GET /auth/me wins over the client-side role derivation — without ever being
 * able to widen beyond the known workspace metadata.
 */
describe("access — workspaces", () => {
  it("exposes exactly the four real workspaces (no invented fifth)", () => {
    expect(WORKSPACES.map((w) => w.key)).toEqual([
      "admin",
      "support",
      "pharmacy",
      "doctor",
    ]);
  });

  it("super_admin reaches every staff workspace via the role fallback", () => {
    expect(workspacesForRole("super_admin").map((w) => w.key)).toEqual([
      "admin",
      "support",
      "pharmacy",
      "doctor",
    ]);
    expect(defaultWorkspacePath("super_admin")).toBe("/admin");
  });

  it("single-workspace roles stay pinned to their own workspace", () => {
    expect(workspacesForRole("admin").map((w) => w.key)).toEqual(["admin"]);
    expect(workspacesForRole("support").map((w) => w.key)).toEqual(["support"]);
    expect(workspacesForRole("pharmacist").map((w) => w.key)).toEqual(["pharmacy"]);
    expect(workspacesForRole("doctor").map((w) => w.key)).toEqual(["doctor"]);
    expect(workspacesForRole("patient")).toEqual([]);
    expect(workspacesForRole("caregiver")).toEqual([]);
  });

  it("prefers the SERVER workspaces list from /auth/me when present", () => {
    const user = { role: "super_admin", workspaces: ["admin", "pharmacy"] };
    expect(workspacesForUser(user).map((w) => w.key)).toEqual(["admin", "pharmacy"]);
  });

  it("drops unknown server keys instead of inventing workspaces", () => {
    const user = { role: "super_admin", workspaces: ["admin", "marketing", "hr"] };
    expect(workspacesForUser(user).map((w) => w.key)).toEqual(["admin"]);
  });

  it("falls back to the role derivation for legacy sessions without the field", () => {
    expect(workspacesForUser({ role: "super_admin" }).map((w) => w.key)).toEqual([
      "admin",
      "support",
      "pharmacy",
      "doctor",
    ]);
    expect(workspacesForUser({ role: "doctor" })).toHaveLength(1);
    expect(workspacesForUser(null)).toEqual([]);
  });
});
