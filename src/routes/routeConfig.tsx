import type { ComponentType } from 'react';
import {
  BookOpen,
  CalendarCheck,
  CalendarRange,
  ClipboardCheck,
  Globe,
  GraduationCap,
  LayoutDashboard,
  MessageCircleCode,
  MessageSquareQuote,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

import { normalizeRole } from '@/lib/roles';
import AiAssistantPage from '@/pages/AiAssistantPage';
import AssessmentsPage from '@/pages/AssessmentsPage';
import ClassesPage from '@/pages/ClassesPage';
import CmsPage from '@/pages/AdminCmsPage';
import DashboardPage from '@/pages/DashboardPage';
import EnrollmentsPage from '@/pages/EnrollmentsPage';
import FinancePage from '@/pages/FinancePage';
import ProgramsPage from '@/pages/ProgramsPage';
import ReviewsPage from '@/pages/ReviewsPage';
import StudentsPage from '@/pages/StudentsPage';
import type { Role } from '@/types/auth.type';

export type NavGroup = 'Utama' | 'Akademik & Siswa' | 'Operasional' | 'AI';

export const NAV_GROUP_ORDER: NavGroup[] = ['Utama', 'Akademik & Siswa', 'Operasional', 'AI'];

export interface AppRoute {
  path: string;
  label: string;
  group: NavGroup;
  icon: LucideIcon;

  roles: Role[];
  component: ComponentType;
}

export function normalizeAppRole(rawRole?: string | null): Role {
  return normalizeRole(rawRole) ?? 'admin';
}

export function canWriteRole(rawRole?: string | null): boolean {
  const role = normalizeAppRole(rawRole);
  return role === 'admin' || role === 'owner' || role === 'laoshi';
}

export const APP_ROUTES: AppRoute[] = [
  {
    path: '/portal',
    label: 'Beranda',
    group: 'Utama',
    icon: LayoutDashboard,
    roles: ['admin', 'owner', 'laoshi'],
    component: DashboardPage,
  },
  {
    path: '/portal/siswa',
    label: 'Data siswa',
    group: 'Akademik & Siswa',
    icon: GraduationCap,
    roles: ['admin', 'owner', 'laoshi'],
    component: StudentsPage,
  },
  {
    path: '/portal/pendaftaran-kelas',
    label: 'Pendaftaran kelas',
    group: 'Akademik & Siswa',
    icon: CalendarCheck,
    roles: ['admin', 'owner', 'laoshi'],
    component: EnrollmentsPage,
  },
  {
    path: '/portal/kelas',
    label: 'Jadwal kelas',
    group: 'Akademik & Siswa',
    icon: CalendarRange,
    roles: ['admin', 'owner', 'laoshi'],
    component: ClassesPage,
  },
  {
    path: '/portal/penilaian',
    label: 'Penilaian',
    group: 'Akademik & Siswa',
    icon: ClipboardCheck,
    roles: ['admin', 'owner', 'laoshi'],
    component: AssessmentsPage,
  },
  {
    path: '/portal/program',
    label: 'Program & jadwal',
    group: 'Akademik & Siswa',
    icon: BookOpen,
    roles: ['admin', 'owner', 'laoshi'],
    component: ProgramsPage,
  },
  {
    path: '/portal/keuangan',
    label: 'Keuangan',
    group: 'Operasional',
    icon: Wallet,
    roles: ['admin', 'owner'],
    component: FinancePage,
  },
  {
    path: '/portal/ulasan',
    label: 'Ulasan siswa',
    group: 'Operasional',
    icon: MessageSquareQuote,
    roles: ['admin', 'owner', 'laoshi'],
    component: ReviewsPage,
  },
  {
    path: '/portal/asisten-ai',
    label: 'Asisten AI',
    group: 'AI',
    icon: MessageCircleCode,
    roles: ['admin', 'owner', 'laoshi'],
    component: AiAssistantPage,
  },
  {
    path: '/portal/cms',
    label: 'Kelola website',
    group: 'Operasional',
    icon: Globe,
    roles: ['admin', 'owner'],
    component: CmsPage,
  },
];

export function routesForRole(role: Role | string): AppRoute[] {
  const resolvedRole = normalizeAppRole(role);
  return APP_ROUTES.filter((r) => r.roles.includes(resolvedRole));
}
