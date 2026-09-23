import { createContext, useCallback, useContext, useEffect, useState } from "react";

import { getMe, logout as logoutApi } from "../api/authApi";
import { clearSessionCache } from "../app/queryClient";

export const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

/**
 * Real session only: tokens come from POST /auth/login|refresh, identity from
 * GET /auth/me. There is deliberately NO dev bypass — an unauthenticated or
 * failed session renders the login flow, never a synthetic user.
 *
 * Storage decision (OPS-004 #14): the panel keeps ONLY the session tokens in
 * localStorage; every business/profile fact is server-owned and re-fetched.
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const res = await getMe();
      setUser(res.data);
      return res.data;
    } catch (err) {
      // A dead session is not an app error: drop the dead tokens and render
      // the login flow (the refresh flow lives in the API client layer).
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const loginUser = (tokens) => {
    localStorage.setItem("access_token", tokens.access_token);
    localStorage.setItem("refresh_token", tokens.refresh_token);
  };

  const logout = () => {
    // Best-effort server-side session invalidation; the local session is
    // always cleared regardless of the network outcome.
    Promise.resolve(logoutApi()).catch(() => undefined);
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    setUser(null);
    // P0 privacy: the next account never inherits this account's cache.
    clearSessionCache();
  };

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        loginUser,
        logout,
        loadUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
