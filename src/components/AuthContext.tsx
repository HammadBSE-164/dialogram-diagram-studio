import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import {
  getMe,
  login as loginApi,
  logout as logoutApi,
  signup as signupApi,
  type User,
} from "@/lib/api";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";
type AuthState = {
  user: User | null;
  status: AuthStatus;
  /** Checks the session only when a protected area is entered — never on the public home page. */
  checkSession: () => Promise<boolean>;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, displayName?: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("unauthenticated");
  const statusRef = useRef<AuthStatus>("unauthenticated");
  const checkedRef = useRef(false);
  const inFlightRef = useRef<Promise<boolean> | null>(null);

  const update = useCallback((nextUser: User | null, nextStatus: AuthStatus) => {
    statusRef.current = nextStatus;
    setUser(nextUser);
    setStatus(nextStatus);
  }, []);

  const checkSession = useCallback((): Promise<boolean> => {
    if (checkedRef.current && statusRef.current === "authenticated") return Promise.resolve(true);
    if (inFlightRef.current) return inFlightRef.current;
    checkedRef.current = true;
    update(null, "loading");

    // apiFetch already attempts a refresh-token rotation on 401 before failing.
    const promise = getMe()
      .then(({ user: current }) => {
        update(current, "authenticated");
        return true;
      })
      .catch(() => {
        update(null, "unauthenticated");
        return false;
      })
      .finally(() => {
        inFlightRef.current = null;
      });

    inFlightRef.current = promise;
    return promise;
  }, [update]);

  const login = useCallback(
    async (email: string, password: string) => {
      const { user: signedIn } = await loginApi(email, password);
      checkedRef.current = true;
      update(signedIn, "authenticated");
    },
    [update],
  );

  const signup = useCallback(
    async (email: string, password: string, displayName = "") => {
      const { user: created } = await signupApi(email, password, displayName);
      checkedRef.current = true;
      update(created, "authenticated");
    },
    [update],
  );

  const logout = useCallback(async () => {
    await logoutApi().catch(() => null);
    checkedRef.current = false;
    update(null, "unauthenticated");
  }, [update]);

  return (
    <AuthContext.Provider value={{ user, status, checkSession, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("AuthProvider is missing");
  return context;
}
