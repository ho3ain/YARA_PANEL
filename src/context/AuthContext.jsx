import { createContext, useContext, useEffect, useState } from "react";
import { getMe } from "../api/authApi";

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

/*
  DEV MODE
  وقتی true باشد:
  - auth backend bypass می‌شود
  - یک کاربر fake ساخته می‌شود
*/
const DEV_MODE = true;

export const AuthProvider = ({ children }) => {

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loginUser = (tokens) => {
    localStorage.setItem("access_token", tokens.access_token);
    localStorage.setItem("refresh_token", tokens.refresh_token);
  };

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    setUser(null);
  };

  const loadUser = async () => {

    if (DEV_MODE) {

      const devUser = {
        id: "dev-user",
        email: "dev@test.com",
        role: "pharmacist",
        first_name: "Dev",
        last_name: "User",
      };

      setUser(devUser);
      setLoading(false);
      return;
    }

    try {

      const res = await getMe();
      setUser(res.data);

    } catch (err) {

      logout();

    } finally {

      setLoading(false);
    }
  };

  useEffect(() => {

    if (DEV_MODE) {
      loadUser();
      return;
    }

    const token = localStorage.getItem("access_token");

    if (token) {
      loadUser();
    } else {
      setLoading(false);
    }

  }, []);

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
