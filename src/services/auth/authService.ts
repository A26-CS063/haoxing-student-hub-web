import type { Session } from '@/types/auth.type';

import { apiAuthService } from './apiAuthService';

export interface AuthService {
  login(email: string, password: string): Promise<Session>;
  logout(): Promise<void>;

  restore(): Session | null;

  refresh?(session: Session): Promise<Session>;
}

export const authService: AuthService = apiAuthService;
