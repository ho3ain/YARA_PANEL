import { useMemo } from "react";

import { useAuth } from "../context/AuthContext";

/**
 * The workspace model (locked Phase-0.5 architecture): ONE operations app,
 * four workspaces. A workspace is reachable only for its role — roles gate
 * capability, permissions gate operations, and the backend stays the sole
 * authority (these checks are UX + defense in depth, never the security
 * boundary).
 */
export const WORKSPACES = [
  {
    key: "admin",
    path: "/admin",
    // SUPER-ADMIN FOUNDATION: super_admin is a REAL role that reaches every
    // staff workspace here (UX/routing only — the backend stays the sole
    // authority and re-checks every request, including org memberships).
    roles: ["admin", "super_admin"],
    label: "مدیریت پلتفرم",
  },
  {
    key: "support",
    path: "/support",
    roles: ["support", "super_admin"],
    label: "پشتیبانی",
  },
  {
    key: "pharmacy",
    path: "/pharmacy",
    roles: ["pharmacist", "super_admin"],
    label: "داروخانه",
  },
  {
    key: "doctor",
    path: "/doctor",
    roles: ["doctor", "super_admin"],
    label: "پزشک",
  },
];

export function workspacesForRole(role) {
  return WORKSPACES.filter((w) => w.roles.includes(role));
}

/**
 * SUPER-ADMIN FOUNDATION §3 — the switcher list is SERVER-owned: GET /auth/me
 * returns `workspaces` derived from the verified role, and this prefers that
 * list (mapped onto the known workspace metadata). The role-based derivation
 * remains only as a fallback for a session object that predates the field —
 * never as a way to widen access: unknown keys from the server are dropped,
 * and every workspace request is authorized by the backend regardless.
 */
export function workspacesForUser(user) {
  if (Array.isArray(user?.workspaces)) {
    return user.workspaces
      .map((key) => WORKSPACES.find((w) => w.key === key))
      .filter(Boolean);
  }
  return workspacesForRole(user?.role);
}

export function defaultWorkspacePath(role) {
  return workspacesForRole(role)[0]?.path ?? null;
}

/**
 * Phase-1 permission semantics mirrored for UX: the backend PermissionGuard
 * requires ALL listed codes (fail-closed). No user → nothing is permitted.
 */
export function usePermission(...codes) {
  const { user } = useAuth();
  const codesKey = codes.join("|");

  return useMemo(() => {
    const granted = Array.isArray(user?.permissions) ? user.permissions : [];
    if (!codesKey) return granted.length > 0;
    return codesKey
      .split("|")
      .every((code) => granted.includes(code));
  }, [user, codesKey]);
}
