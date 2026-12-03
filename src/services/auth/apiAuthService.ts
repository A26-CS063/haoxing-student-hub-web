import { AuthError, type Role, type Session } from "@/types/auth";

import type { AuthService } from "./authService";
import { clearSession, readSession, writeSession } from "./sessionStore";

/**
 * Login ke backend haoxing-core-api.
 *
 * Kontrak (dari Swagger):
 *   POST /api/v1/auth/login  { email, password }
 *   200 -> { success, message, data: { accessToken, refreshToken, user: { id, fullName, email, role } } }
 *   gagal -> { success: false, message }
 *
 * Peran di backend: "admin" dan "pemilik". Frontend memakai "admin" dan "owner",
 * jadi dipetakan di ROLE_MAP. Peran lain ditolak.
 */
const DEFAULT_API_URL = "http://localhost:3000/api/v1";

const ROLE_MAP: Record<string, Role> = {
  admin: "admin",
  pemilik: "owner",
};

/** Cadangan jika kedaluwarsa token tidak terbaca. Backend: access token berlaku 1 hari. */
const FALLBACK_SESSION_MS = 24 * 60 * 60 * 1000;

interface LoginData {
  accessToken: string;
  refreshToken: string;
  user: { id: string; fullName: string; email: string; role: string };
}

function isString(v: unknown): v is string {
  return typeof v === "string" && v.length > 0;
}

function parseLoginData(body: unknown): LoginData | null {
  const data = (body as { data?: Record<string, unknown> } | null)?.data;
  const user = data?.user as Record<string, unknown> | undefined;
  if (!data || !user) return null;
  if (!isString(data.accessToken) || !isString(data.refreshToken)) return null;
  if (!isString(user.id) || !isString(user.fullName) || !isString(user.email) || !isString(user.role)) {
    return null;
  }
  return {
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    user: { id: user.id, fullName: user.fullName, email: user.email, role: user.role },
  };
}

function backendMessage(body: unknown): string | null {
  const m = (body as { message?: unknown } | null)?.message;
  return typeof m === "string" && m.length > 0 ? m : null;
}

/** Membaca waktu kedaluwarsa (klaim "exp") dari JWT. Mengembalikan milidetik, atau null. */
export function readJwtExpiry(token: string): number | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const b64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, "="));
    const exp = (JSON.parse(json) as { exp?: unknown }).exp;
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
}

function rateLimitMessage(res: Response): string {
  const raw = res.headers.get("RateLimit-Reset") ?? res.headers.get("Retry-After");
  const seconds = raw ? Number(raw) : NaN;
  if (Number.isFinite(seconds) && seconds > 0) {
    const minutes = Math.ceil(seconds / 60);
    return `Terlalu banyak percobaan masuk. Coba lagi dalam ${minutes} menit.`;
  }
  return "Terlalu banyak percobaan masuk. Coba lagi beberapa menit lagi.";
}

export function createApiAuthService(baseUrl: string): AuthService {
  const root = baseUrl.replace(/\/+$/, "");

  return {
    async login(email, password) {
      let res: Response;
      try {
        res = await fetch(`${root}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim(), password }),
        });
      } catch {
        throw new AuthError(
          "network",
          "Tidak dapat terhubung ke server. Pastikan backend berjalan, lalu coba lagi.",
        );
      }

      const body: unknown = await res.json().catch(() => null);

      if (res.status === 429) throw new AuthError("rate_limited", rateLimitMessage(res));
      if (res.status === 401) {
        throw new AuthError("invalid_credentials", "Email atau kata sandi salah.");
      }
      if (res.status === 403) {
        throw new AuthError(
          "account_disabled",
          backendMessage(body) ?? "Akun ini dinonaktifkan. Hubungi pemilik lembaga.",
        );
      }
      if (res.status === 400 || res.status === 422) {
        throw new AuthError(
          "invalid_credentials",
          backendMessage(body) ?? "Email atau kata sandi salah.",
        );
      }
      if (!res.ok) {
        throw new AuthError(
          "server_error",
          `Server sedang bermasalah (kode ${res.status}). Coba lagi nanti.`,
        );
      }

      const data = parseLoginData(body);
      if (!data) {
        throw new AuthError("server_error", "Respons server tidak sesuai. Hubungi tim backend.");
      }

      const role = ROLE_MAP[data.user.role];
      if (!role) {
        throw new AuthError("unknown_role", "Peran akun tidak dikenali. Hubungi pengelola sistem.");
      }

      const session: Session = {
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        expiresAt: readJwtExpiry(data.accessToken) ?? Date.now() + FALLBACK_SESSION_MS,
        user: { id: data.user.id, email: data.user.email, fullName: data.user.fullName, role },
      };
      writeSession(session);
      return session;
    },

    /** Sesi lokal dihapus lebih dulu; pemberitahuan ke server dicoba sebisanya (maks 3 detik). */
    async logout() {
      const session = readSession();
      clearSession();
      if (!session) return;
      try {
        await fetch(`${root}/auth/logout`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.accessToken}`,
          },
          body: JSON.stringify({ refreshToken: session.refreshToken }),
          signal: AbortSignal.timeout(3000),
        });
      } catch {
        /* abaikan: yang penting sesi di browser sudah hilang */
      }
    },

    restore() {
      return readSession();
    },
  };
}

export const apiAuthService = createApiAuthService(
  import.meta.env?.VITE_API_URL ?? DEFAULT_API_URL,
);