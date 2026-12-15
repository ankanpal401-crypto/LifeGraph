
import { createContext, useContext, useEffect, useState } from "react";
import API from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore the logged-in user and their role.
  useEffect(() => {
    const token = localStorage.getItem("lifegraph_token");

    if (!token) {
      setLoading(false);
      return;
    }

    API.get("/api/auth/me")
      .then((response) => {
        setUser(response.data.user);
      })
      .catch(() => {
        localStorage.removeItem("lifegraph_token");
        setUser(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  // Login
  const login = async (email, password) => {
    const response = await API.post(
      "/api/auth/login",
      new URLSearchParams({
        username: email,
        password: password,
      }),
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      }
    );

    localStorage.setItem(
      "lifegraph_token",
      response.data.access_token
    );

    // Fetch the complete user profile, including role.
    const profileResponse = await API.get("/api/auth/me");

    setUser(profileResponse.data.user);

    return {
      ...response.data,
      user: profileResponse.data.user,
    };
  };

  // Register
  const register = async (username, email, password) => {
    const response = await API.post("/api/auth/register", {
      username,
      email,
      password,
    });

    return response.data;
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("lifegraph_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isAuthenticated: Boolean(user),
        isSuperAdmin: user?.role === "super_admin",
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
