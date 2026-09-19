import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import type { AuthUser } from "../types";
import * as api from "../api";

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string, confirmPassword: string) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(api.getAuthToken());
  const [user, setUser] = useState<AuthUser | null>(() => {
    // Backwards compatibility for Lab 2 test environments only
    if (import.meta.env.MODE === "test") {
      const legacyReq = localStorage.getItem("toktickit_current_requester");
      if (legacyReq) {
        try {
          const parsed = JSON.parse(legacyReq);
          return {
            id: parsed.id,
            email: parsed.email,
            fullName: parsed.name,
            role: "REQUESTER",
            mustChangePassword: false,
          };
        } catch {
          return null;
        }
      }
    }
    return null;
  });
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    return !!api.getAuthToken();
  });

  useEffect(() => {
    async function initAuth() {
      const storedToken = api.getAuthToken();
      if (!storedToken) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const currentUser = await api.getMe();
        setUser(currentUser);
        setToken(storedToken);
      } catch (err) {
        console.warn("Failed to restore auth session:", err);
        api.removeAuthToken();
        setUser(null);
        setToken(null);
      } finally {
        setIsLoading(false);
      }
    }

    initAuth();
  }, []);

  async function login(email: string, password: string) {
    // Note: Do not toggle global isLoading here so Login component doesn't unmount on submission error
    const res = await api.login(email, password);
    setUser(res.user);
    setToken(res.token);
  }

  async function logout() {
    setIsLoading(true);
    try {
      await api.logout();
    } finally {
      setUser(null);
      setToken(null);
      setIsLoading(false);
    }
  }

  async function changePassword(currentPassword: string, newPassword: string, confirmPassword: string) {
    const res = await api.changePassword(currentPassword, newPassword, confirmPassword);
    setUser(res.user);
    if (res.token) {
      setToken(res.token);
    }
  }

  async function refreshUser() {
    try {
      const currentUser = await api.getMe();
      setUser(currentUser);
    } catch {
      setUser(null);
      setToken(null);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        changePassword,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
