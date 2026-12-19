export type Role = 'admin' | 'owner' | 'laoshi';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
}

export interface Session {
  accessToken: string;

  refreshToken?: string;
  user: AuthUser;

  expiresAt: number;
}

export type AuthErrorCode =
  'invalid_credentials' | 'account_disabled' | 'rate_limited' | 'unknown_role' | 'server_error' | 'network';

export class AuthError extends Error {
  code: AuthErrorCode;
  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
  }
}
