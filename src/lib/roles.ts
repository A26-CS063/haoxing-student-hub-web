import type { Role } from '@/types/auth.type';

export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Admin',
  owner: 'Pemilik',
  laoshi: 'Laoshi',
};

export const ROLE_DESCRIPTION: Record<Role, string> = {
  admin: 'Kelola data siswa, dokumen, dan aturan tindak lanjut dalam satu tempat.',
  owner: 'Akses penuh untuk mengelola seluruh operasional, keuangan, akademik, dan website.',
  laoshi: 'Kelola data akademik, jadwal kelas, dan penilaian siswa.',
};

/**
 * Normalizes a raw role value from API or storage into a supported application Role.
 */
export function normalizeRole(rawRole: unknown): Role | null {
  if (!rawRole) return null;
  const normalized = String(rawRole).trim().toLowerCase();
  if (normalized === 'owner' || normalized === 'pemilik') {
    return 'owner';
  }
  if (normalized === 'laoshi') {
    return 'laoshi';
  }
  if (normalized === 'admin') {
    return 'admin';
  }
  return null;
}

/**
 * Type guard checking whether a value is a recognized Role literal.
 */
export function isValidRole(rawRole: unknown): rawRole is Role {
  return rawRole === 'admin' || rawRole === 'owner' || rawRole === 'laoshi';
}
