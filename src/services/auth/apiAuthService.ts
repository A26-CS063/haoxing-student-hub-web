import { ApiClientError } from '@/lib/api/apiError';
import { apiPost } from '@/lib/api/axiosClient';
import { AuthError, type Role, type Session } from '@/types/auth.type';

import { clearSession, readSession, writeSession } from './sessionStore';

type AuthUser = Session['user'];

const DEFAULT_SESSION_TTL_MS = 24 * 60 * 60 * 1000;

export interface LoginCredentials {
  email: string;
  password: string;
}

function normalizeRole(rawRole: unknown): Role {
  const value = String(rawRole ?? '')
    .toLowerCase()
    .trim();
  if (value === 'owner' || value === 'pemilik') return 'owner';
  return 'admin';
}

function parseExpiresAt(raw: Record<string, unknown>): number | undefined {
  if (typeof raw.expiresAt === 'number' && Number.isFinite(raw.expiresAt)) {
    return raw.expiresAt < 1e12 ? raw.expiresAt * 1000 : raw.expiresAt;
  }
  if (typeof raw.expires_at === 'number' && Number.isFinite(raw.expires_at)) {
    return raw.expires_at < 1e12 ? raw.expires_at * 1000 : raw.expires_at;
  }

  const expiresIn =
    typeof raw.expiresIn === 'number' ? raw.expiresIn : typeof raw.expires_in === 'number' ? raw.expires_in : undefined;

  if (typeof expiresIn === 'number' && Number.isFinite(expiresIn) && expiresIn > 0) {
    return Date.now() + expiresIn * 1000;
  }

  return undefined;
}

function mapUser(rawUser: unknown, fallbackEmail = ''): AuthUser {
  const u = rawUser && typeof rawUser === 'object' ? (rawUser as Record<string, unknown>) : {};

  return {
    id: String(u.id ?? u.userId ?? u.user_id ?? ''),
    email: String(u.email ?? fallbackEmail),
    fullName: String(u.fullName ?? u.full_name ?? u.name ?? fallbackEmail),
    role: normalizeRole(u.role),
  };
}

function buildSession(
  payload: Record<string, unknown>,
  tokensObj: Record<string, unknown>,
  accessToken: string,
  fallbackRefreshToken?: string,
  fallbackUser?: AuthUser,
  fallbackExpiresAt?: number,
): Session {
  const refreshTokenRaw = tokensObj.refreshToken ?? tokensObj.refresh_token ?? fallbackRefreshToken;
  const refreshToken =
    typeof refreshTokenRaw === 'string' && refreshTokenRaw.trim() ? refreshTokenRaw.trim() : undefined;

  const user =
    payload.user !== undefined
      ? mapUser(payload.user, fallbackUser?.email ?? '')
      : (fallbackUser ?? mapUser(payload, ''));

  const expiresAt =
    parseExpiresAt(tokensObj) ?? parseExpiresAt(payload) ?? fallbackExpiresAt ?? Date.now() + DEFAULT_SESSION_TTL_MS;

  return {
    accessToken,
    refreshToken,
    expiresAt,
    user,
  };
}

export async function loginWithApi(email: string, password: string): Promise<Session> {
  const cleanEmail = email.trim();
  let payload: Record<string, unknown>;

  try {
    payload = await apiPost<Record<string, unknown>>('/auth/login', {
      email: cleanEmail,
      password,
    });
  } catch (err: unknown) {
    if (err instanceof ApiClientError) {
      if (err.status === 429) {
        throw new AuthError('rate_limited', err.message);
      }
      if (err.status && err.status >= 500) {
        throw new AuthError('server_error', err.message);
      }
      throw new AuthError('invalid_credentials', err.message);
    }
    throw new AuthError('network', 'Tidak dapat terhubung ke server.');
  }

  const tokensObj =
    payload.tokens && typeof payload.tokens === 'object' ? (payload.tokens as Record<string, unknown>) : payload;

  const accessToken = String(tokensObj.accessToken ?? tokensObj.access_token ?? payload.token ?? '').trim();

  if (!accessToken) {
    throw new AuthError('server_error', 'Respons login dari server tidak menyertakan access token.');
  }

  const session = buildSession(
    payload,
    tokensObj,
    accessToken,
    undefined,
    mapUser(payload.user ?? payload, cleanEmail),
  );

  writeSession(session);
  return session;
}

export async function refreshSessionToken(currentSession?: Session): Promise<Session> {
  const activeSession = currentSession ?? readSession();
  const refreshToken = activeSession?.refreshToken;

  if (!refreshToken) {
    throw new AuthError('invalid_credentials', 'Sesi tidak dapat diperbarui.');
  }

  let payload: Record<string, unknown>;
  try {
    payload = await apiPost<Record<string, unknown>>('/auth/refresh', {
      refreshToken,
    });
  } catch (err: unknown) {
    clearSession();
    if (err instanceof ApiClientError && err.status && err.status >= 500) {
      throw new AuthError('server_error', 'Terjadi gangguan pada server.');
    }
    throw new AuthError('invalid_credentials', 'Sesi telah berakhir.');
  }

  const tokensObj =
    payload.tokens && typeof payload.tokens === 'object' ? (payload.tokens as Record<string, unknown>) : payload;

  const nextAccessToken = String(tokensObj.accessToken ?? tokensObj.access_token ?? payload.token ?? '').trim();

  if (!nextAccessToken) {
    clearSession();
    throw new AuthError('server_error', 'Token pembaruan tidak valid.');
  }

  const nextSession = buildSession(payload, tokensObj, nextAccessToken, refreshToken, activeSession?.user);

  writeSession(nextSession);
  return nextSession;
}

export async function logoutFromApi(): Promise<void> {
  const current = readSession();
  try {
    if (current?.accessToken) {
      await apiPost('/auth/logout').catch(() => undefined);
    }
  } finally {
    clearSession();
  }
}

export const apiAuthService = {
  restore: readSession,
  login: loginWithApi,
  refresh: refreshSessionToken,
  logout: logoutFromApi,
};
