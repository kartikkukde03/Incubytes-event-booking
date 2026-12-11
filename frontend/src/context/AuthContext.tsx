import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { loginUser, registerUser } from "../api/auth";
import { registerUnauthorizedHandler } from "../api/client";
import type { LoginRequest, RegisterRequest, User } from "../types/api";

const AUTH_STORAGE_KEY = "stagepass_auth";

interface StoredAuthState {
  token: string;
  user: User;
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  sessionNotice: string | null;
  clearSessionNotice: () => void;
  login: (payload: LoginRequest) => Promise<User>;
  register: (payload: RegisterRequest) => Promise<User>;
  logout: (notice?: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredAuth(): StoredAuthState | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<StoredAuthState>;
    if (typeof parsed.token === "string" && parsed.user && typeof parsed.user.id === "number") {
      return { token: parsed.token, user: parsed.user };
    }
    return null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<StoredAuthState | null>(() => readStoredAuth());
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const persistAuth = useCallback((nextAuth: StoredAuthState | null) => {
    setAuth(nextAuth);
    if (nextAuth) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextAuth));
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  }, []);

  const logout = useCallback(
    (notice?: string) => {
      persistAuth(null);
      setSessionNotice(notice ?? null);
    },
    [persistAuth],
  );

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      logout("Your session has expired. Please sign in again.");
    });
    return () => registerUnauthorizedHandler(null);
  }, [logout]);

  const login = useCallback(
    async (payload: LoginRequest): Promise<User> => {
      const response = await loginUser(payload);
      persistAuth({ token: response.access_token, user: response.user });
      setSessionNotice(null);
      return response.user;
    },
    [persistAuth],
  );

  const register = useCallback(
    async (payload: RegisterRequest): Promise<User> => {
      await registerUser(payload);
      // Backend /register returns UserResponse without a token; log in right away for seamless onboarding.
      return login({ email: payload.email, password: payload.password });
    },
    [login],
  );

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: auth?.user ?? null,
      token: auth?.token ?? null,
      isAuthenticated: Boolean(auth?.token && auth?.user),
      isAdmin: auth?.user?.role === "admin",
      sessionNotice,
      clearSessionNotice,
      login,
      register,
      logout,
    }),
    [auth, clearSessionNotice, login, logout, register, sessionNotice],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
