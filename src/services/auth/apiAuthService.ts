import { SESSION_KEY } from "./sessionStore";
import { AuthError, type Role, type Session } from "@/types/auth.type";

type AuthUser = Session["user"];

const RAW_BASE_URL =
  import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || "";
const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, "");

const DEFAULT_SESSION_TTL_MS = 60 * 60 * 1000;

export interface LoginCredentials {
  email: string;
  password: string;
}

function buildUrl(path: string): string {
  const cleanBase = API_BASE_URL.replace(/\/+$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;

  if (cleanBase.endsWith("/api/v1") && cleanPath.startsWith("/api/v1")) {
    return `${cleanBase}${cleanPath.slice("/api/v1".length)}`;
  }

  return `${cleanBase}${cleanPath}`;
}

function unwrapData(json: unknown): Record<string, unknown> {
  if (!json || typeof json !== "object") return {};
  const record = json as Record<string, unknown>;
  if (record.data && typeof record.data === "object") {
    return record.data as Record<string, unknown>;
  }
  return record;
}

function normalizeRole(rawRole: unknown): Role {
  const value = String(rawRole ?? "").toLowerCase().trim();
  if (value === "owner" || value === "pemilik") return "owner";
  return "admin";
}

function parseExpiresAt(raw: Record<string, unknown>): number | undefined {
  if (typeof raw.expiresAt === "number" && Number.isFinite(raw.expiresAt)) {
    return raw.expiresAt < 1e12 ? raw.expiresAt * 1000 : raw.expiresAt;
  }
  if (typeof raw.expires_at === "number" && Number.isFinite(raw.expires_at)) {
    return raw.expires_at < 1e12 ? raw.expires_at * 1000 : raw.expires_at;
  }

  const expiresIn =
    typeof raw.expiresIn === "number"
      ? raw.expiresIn
      : typeof raw.expires_in === "number"
        ? raw.expires_in
        : undefined;

  if (typeof expiresIn === "number" && Number.isFinite(expiresIn) && expiresIn > 0) {
    return Date.now() + expiresIn * 1000;
  }

  return undefined;
}

function mapUser(rawUser: unknown, fallbackEmail = ""): AuthUser {
  const u =
    rawUser && typeof rawUser === "object"
      ? (rawUser as Record<string, unknown>)
      : {};

  return {
    id: String(u.id ?? u.userId ?? u.user_id ?? ""),
    email: String(u.email ?? fallbackEmail),
    fullName: String(u.fullName ?? u.full_name ?? u.name ?? fallbackEmail),
    role: normalizeRole(u.role),
  };
}

function writeSessionStorage(session: Session): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Abaikan error storage agar alur autentikasi tidak terhenti
  }
}

export function clearStoredSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Abaikan error storage
  }
}

function buildSession(
  payload: Record<string, unknown>,
  tokensObj: Record<string, unknown>,
  accessToken: string,
  fallbackRefreshToken?: string,
  fallbackUser?: AuthUser,
  fallbackExpiresAt?: number,
): Session {
  const refreshTokenRaw =
    tokensObj.refreshToken ?? tokensObj.refresh_token ?? fallbackRefreshToken;
  const refreshToken =
    typeof refreshTokenRaw === "string" && refreshTokenRaw.trim()
      ? refreshTokenRaw.trim()
      : undefined;

  const user =
    payload.user !== undefined
      ? mapUser(payload.user, fallbackUser?.email ?? "")
      : fallbackUser ?? mapUser(payload, "");

  const expiresAt =
    parseExpiresAt(tokensObj) ??
    parseExpiresAt(payload) ??
    fallbackExpiresAt ??
    Date.now() + DEFAULT_SESSION_TTL_MS;

  return {
    accessToken,
    refreshToken,
    expiresAt,
    user,
  };
}

export function restoreSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<Session>;
    const token = String(parsed.accessToken ?? "").trim();
    if (!token) return null;

    if (typeof parsed.expiresAt === "number" && Date.now() >= parsed.expiresAt) {
      clearStoredSession();
      return null;
    }

    return {
      accessToken: token,
      refreshToken:
        typeof parsed.refreshToken === "string" && parsed.refreshToken.trim()
          ? parsed.refreshToken.trim()
          : undefined,
      expiresAt:
        typeof parsed.expiresAt === "number" && Number.isFinite(parsed.expiresAt)
          ? parsed.expiresAt
          : Date.now() + DEFAULT_SESSION_TTL_MS,
      user: mapUser(parsed.user, parsed.user?.email ?? ""),
    };
  } catch {
    return null;
  }
}

export async function loginWithApi(
  email: string,
  password: string,
): Promise<Session> {
  if (!API_BASE_URL) {
    throw new AuthError(
      "invalid_credentials",
      "URL API backend belum dikonfigurasi.",
    );
  }

  const cleanEmail = email.trim();
  let response: Response;

  try {
    response = await fetch(buildUrl("/api/v1/auth/login"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ email: cleanEmail, password }),
    });
  } catch {
    throw new AuthError("network", "Tidak dapat terhubung ke server.");
  }

  const json = (await response.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;

  if (!response.ok) {
    const serverMessage =
      (typeof json?.message === "string" && json.message) ||
      "Email atau kata sandi tidak valid.";

    if (response.status === 429) {
      throw new AuthError("rate_limited", serverMessage);
    }
    if (response.status >= 500) {
      throw new AuthError("server_error", serverMessage);
    }
    throw new AuthError("invalid_credentials", serverMessage);
  }

  const payload = unwrapData(json);
  const tokensObj =
    payload.tokens && typeof payload.tokens === "object"
      ? (payload.tokens as Record<string, unknown>)
      : payload;

  const accessToken = String(
    tokensObj.accessToken ?? tokensObj.access_token ?? payload.token ?? "",
  ).trim();

  if (!accessToken) {
    throw new AuthError(
      "server_error",
      "Respons login dari server tidak menyertakan access token.",
    );
  }

  const session = buildSession(
    payload,
    tokensObj,
    accessToken,
    undefined,
    mapUser(payload.user ?? payload, cleanEmail),
  );

  writeSessionStorage(session);
  return session;
}

export async function refreshSessionToken(
  currentSession?: Session,
): Promise<Session> {
  const activeSession = currentSession ?? restoreSession();
  const refreshToken = activeSession?.refreshToken;

  if (!API_BASE_URL || !refreshToken) {
    throw new AuthError("invalid_credentials", "Sesi tidak dapat diperbarui.");
  }

  let response: Response;
  try {
    response = await fetch(buildUrl("/api/v1/auth/refresh"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ refreshToken }),
    });
  } catch {
    throw new AuthError(
      "network",
      "Gagal memperbarui sesi karena gangguan jaringan.",
    );
  }

  if (!response.ok) {
    clearStoredSession();
    if (response.status >= 500) {
      throw new AuthError("server_error", "Terjadi gangguan pada server.");
    }
    throw new AuthError("invalid_credentials", "Sesi telah berakhir.");
  }

  const json = (await response.json().catch(() => null)) as unknown;
  const payload = unwrapData(json);
  const tokensObj =
    payload.tokens && typeof payload.tokens === "object"
      ? (payload.tokens as Record<string, unknown>)
      : payload;

  const nextAccessToken = String(
    tokensObj.accessToken ?? tokensObj.access_token ?? payload.token ?? "",
  ).trim();

  if (!nextAccessToken) {
    clearStoredSession();
    throw new AuthError("server_error", "Token pembaruan tidak valid.");
  }

  const nextSession = buildSession(
    payload,
    tokensObj,
    nextAccessToken,
    refreshToken,
    activeSession?.user,
  );

  writeSessionStorage(nextSession);
  return nextSession;
}

export async function logoutFromApi(): Promise<void> {
  const current = restoreSession();
  try {
    if (API_BASE_URL && current?.accessToken) {
      await fetch(buildUrl("/api/v1/auth/logout"), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${current.accessToken}`,
          Accept: "application/json",
        },
      });
    }
  } finally {
    clearStoredSession();
  }
}

export const apiAuthService = {
  restore: restoreSession,
  login: loginWithApi,
  refresh: refreshSessionToken,
  logout: logoutFromApi,
};