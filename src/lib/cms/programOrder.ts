import type { ProgramResponse } from '@/types/program.types';
import type { PublicProgramItem } from '@/types/public.types';

const PROGRAM_ORDER_STORAGE_KEY = 'hsh.cms.programOrder';

export function readProgramOrder(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PROGRAM_ORDER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function writeProgramOrder(order: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROGRAM_ORDER_STORAGE_KEY, JSON.stringify(order));
  } catch {
    // Ignore storage quota errors
  }
}

export function sortProgramsBySavedOrder<T extends ProgramResponse | PublicProgramItem>(
  programs: T[],
  savedOrder: string[],
): T[] {
  if (!savedOrder.length) return programs;
  const orderMap = new Map<string, number>();
  savedOrder.forEach((id, index) => orderMap.set(id, index));

  return [...programs].sort((a, b) => {
    const indexA = orderMap.get(a.programId);
    const indexB = orderMap.get(b.programId);
    if (indexA !== undefined && indexB !== undefined) return indexA - indexB;
    if (indexA !== undefined) return -1;
    if (indexB !== undefined) return 1;
    return 0;
  });
}
