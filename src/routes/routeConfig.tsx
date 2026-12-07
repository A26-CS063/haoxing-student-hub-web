import type { ComponentType } from "react";
import {
  BellRing,
  CalendarCheck,
  ClipboardCheck,
  FileText,
  Globe,
  GraduationCap,
  LayoutDashboard,
  SlidersHorizontal,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

import AiAssistantPage from "@/pages/AiAssistantPage";
import AssessmentsPage from "@/pages/AssessmentsPage";
import CmsPage from "@/pages/AdminCmsPage";
import DashboardPage from "@/pages/DashboardPage";
import EnrollmentsPage from "@/pages/EnrollmentsPage";
import StudentsPage from "@/pages/StudentsPage";
import type { Role } from "@/types/auth";

export interface AppRoute {
  path: string;
  label: string;
  icon: LucideIcon;
  /** Peran yang boleh membuka halaman ini. Menu di sidebar mengikuti daftar ini. */
  roles: Role[];
  component: ComponentType;
}

/**
 * SATU SUMBER KEBENARAN untuk rute dan menu.
 * Menambah halaman baru = menambah satu baris di sini; sidebar dan penjaga rute ikut otomatis.
 * Catatan: ini hanya pembatas tampilan. Penegakan sebenarnya ada di backend (RBAC) dan RLS database.
 */
export const APP_ROUTES: AppRoute[] = [
  { path: "/portal", label: "Beranda", icon: LayoutDashboard, roles: ["admin", "owner"], component: DashboardPage },
  { path: "/portal/siswa", label: "Data siswa", icon: GraduationCap, roles: ["admin", "owner"], component: StudentsPage },
  { path: "/portal/pendaftaran-kelas", label: "Pendaftaran kelas", icon: CalendarCheck, roles: ["admin", "owner"], component: EnrollmentsPage },
  { path: "/portal/penilaian", label: "Penilaian", icon: ClipboardCheck, roles: ["admin", "owner"], component: AssessmentsPage },
  { path: "/portal/asisten-ai", label: "Asisten AI", icon: Sparkles, roles: ["admin", "owner"], component: AiAssistantPage },
  { path: "/portal/cms", label: "Kelola website", icon: Globe, roles: ["admin"], component: CmsPage },

];

export function routesForRole(role: Role): AppRoute[] {
  return APP_ROUTES.filter((r) => r.roles.includes(role));
}