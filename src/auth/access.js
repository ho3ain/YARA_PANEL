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
    roles: ["admin"],
    label: "مدیریت پلتفرم",
  },
  {
    key: "support",
    path: "/support",
    roles: ["support"],
    label: "پشتیبانی",
  },
  {
    key: "pharmacy",
    path: "/pharmacy",
    roles: ["pharmacist"],
    label: "داروخانه",
  },
  {
    key: "doctor",
    path: "/doctor",
    roles: ["doctor"],
    label: "پزشک",
  },
];

export function workspacesForRole(role) {
  return WORKSPACES.filter((w) => w.roles.includes(role));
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
