import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { ApiError, getMe, login as loginApi, logout as logoutApi, refreshSession, signup as signupApi, type User } from "@/lib/api";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";
type AuthState = {
  user: User | null;
  status: AuthStatus;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, displayName?: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { user: current } = await getMe();
        if (active) {
          setUser(current);
          setStatus("authenticated");
        }
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          try {
            const { user: refreshed } = await refreshSession();
            if (active) {
              setUser(refreshed);
              setStatus("authenticated");
            }
          } catch {
            if (active) setStatus("unauthenticated");
          }
        } else if (active) {
          setStatus("unauthenticated");
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { user: signedIn } = await loginApi(email, password);
    setUser(signedIn);
    setStatus("authenticated");
  }, []);

  const signup = useCallback(async (email: string, password: string, displayName = "") => {
    const { user: created } = await signupApi(email, password, displayName);
    setUser(created);
    setStatus("authenticated");
  }, []);

  const logout = useCallback(async () => {
    await logoutApi().catch(() => null);
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  return <AuthContext.Provider value={{ user, status, login, signup, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("AuthProvider is missing");
  return context;
}
