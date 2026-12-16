import type { ComponentType } from 'react';
import {
  BookOpen,
  CalendarCheck,
  CalendarRange,
  ClipboardCheck,
  Gauge,
  Globe,
  GraduationCap,
  LayoutDashboard,
  MessageCircleCode,
  MessageSquareQuote,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

import AiAssistantPage from '@/pages/AiAssistantPage';
import AssessmentsPage from '@/pages/AssessmentsPage';
import ClassesPage from '@/pages/ClassesPage';
import CmsPage from '@/pages/AdminCmsPage';
import DashboardPage from '@/pages/DashboardPage';
import EnrollmentsPage from '@/pages/EnrollmentsPage';
import FinancePage from '@/pages/FinancePage';
import LevelRecommendationPage from '@/pages/LevelRecommendationPage';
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
  const normalized = String(rawRole ?? '')
    .trim()
    .toLowerCase();
  if (normalized === 'owner' || normalized === 'pemilik') {
    return 'owner';
  }
  return 'admin';
}

export function canWriteRole(rawRole?: string | null): boolean {
  return normalizeAppRole(rawRole) === 'admin';
}

export const APP_ROUTES: AppRoute[] = [
  {
    path: '/portal',
    label: 'Beranda',
    group: 'Utama',
    icon: LayoutDashboard,
    roles: ['admin', 'owner'],
    component: DashboardPage,
  },
  {
    path: '/portal/siswa',
    label: 'Data siswa',
    group: 'Akademik & Siswa',
    icon: GraduationCap,
    roles: ['admin', 'owner'],
    component: StudentsPage,
  },
  {
    path: '/portal/pendaftaran-kelas',
    label: 'Pendaftaran kelas',
    group: 'Akademik & Siswa',
    icon: CalendarCheck,
    roles: ['admin', 'owner'],
    component: EnrollmentsPage,
  },
  {
    path: '/portal/kelas',
    label: 'Jadwal kelas',
    group: 'Akademik & Siswa',
    icon: CalendarRange,
    roles: ['admin', 'owner'],
    component: ClassesPage,
  },
  {
    path: '/portal/penilaian',
    label: 'Penilaian',
    group: 'Akademik & Siswa',
    icon: ClipboardCheck,
    roles: ['admin', 'owner'],
    component: AssessmentsPage,
  },
  {
    path: '/portal/program',
    label: 'Program & jadwal',
    group: 'Akademik & Siswa',
    icon: BookOpen,
    roles: ['admin', 'owner'],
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
    roles: ['admin', 'owner'],
    component: ReviewsPage,
  },
  {
    path: '/portal/asisten-ai',
    label: 'Asisten AI',
    group: 'AI',
    icon: MessageCircleCode,
    roles: ['admin', 'owner'],
    component: AiAssistantPage,
  },
  {
    path: '/portal/rekomendasi-level',
    label: 'Rekomendasi level',
    group: 'AI',
    icon: Gauge,
    roles: ['admin'],
    component: LevelRecommendationPage,
  },
  {
    path: '/portal/cms',
    label: 'Kelola website',
    group: 'Operasional',
    icon: Globe,
    roles: ['admin'],
    component: CmsPage,
  },
];

export function routesForRole(role: Role | string): AppRoute[] {
  const resolvedRole = normalizeAppRole(role);
  return APP_ROUTES.filter((r) => r.roles.includes(resolvedRole));
}
