import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { authService } from "@/services/auth/authService";
import { SESSION_KEY } from "@/services/auth/sessionStore";
import { AuthError, type Role, type Session } from "@/types/auth.type";

type AuthNotice = "session_expired" | null;

interface AuthContextValue {
  session: Session | null;
  role: Role | null;
  canWrite: boolean;
  isOwner: boolean;
  notice: AuthNotice;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  clearNotice: () => void;
}

function normalizeRole(rawRole: unknown): Role | null {
  if (!rawRole) return null;
  const normalized = String(rawRole).trim().toLowerCase();
  if (normalized === "owner" || normalized === "pemilik") {
    return "owner";
  }
  if (normalized === "admin") {
    return "admin";
  }
  return null;
}

/** Perbarui token 1 menit sebelum kedaluwarsa. */
const REFRESH_LEAD_MS = 60_000;
/** Jeda sebelum mencoba lagi bila gangguan sementara (jaringan atau server). */
const RETRY_MS = 30_000;

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => authService.restore());
  const [notice, setNotice] = useState<AuthNotice>(null);

  const login = useCallback(async (email: string, password: string) => {
    const next = await authService.login(email, password);
    setNotice(null);
    setSession(next);
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setSession(null);
  }, []);

  // Menjaga sesi (FR-01): memperbarui token sebelum habis, atau keluar otomatis bila gagal.
  useEffect(() => {
    if (!session) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const canRefresh = !!session.refreshToken && !!authService.refresh;

    const expire = () => {
      void authService.logout();
      setSession(null);
      setNotice("session_expired");
    };

    const attempt = async () => {
      if (cancelled) return;
      if (!canRefresh) return expire();
      try {
        const next = await authService.refresh?.(session);
        // Sesi baru memicu efek ini berjalan ulang dan menjadwalkan pembaruan berikutnya.
        if (!cancelled && next) setSession(next);
      } catch (err) {
        if (cancelled) return;
        const temporary =
          err instanceof AuthError &&
          (err.code === "network" || err.code === "server_error" || err.code === "rate_limited");
        if (temporary && Date.now() < session.expiresAt) {
          timer = setTimeout(attempt, RETRY_MS);
        } else {
          expire();
        }
      }
    };

    const lead = canRefresh ? REFRESH_LEAD_MS : 0;
    timer = setTimeout(attempt, Math.max(session.expiresAt - lead - Date.now(), 0));

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [session]);

  // Logout/login di tab lain ikut tersinkron.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === SESSION_KEY) setSession(authService.restore());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const resolvedRole = normalizeRole(session?.user.role);
    return {
      session,
      role: resolvedRole,
      canWrite: resolvedRole === "admin",
      isOwner: resolvedRole === "owner",
      notice,
      login,
      logout,
      clearNotice: () => setNotice(null),
    };
  }, [session, notice, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus dipakai di dalam <AuthProvider>");
  return ctx;
}