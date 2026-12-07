import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { ROLE_DESCRIPTION, ROLE_LABEL } from "@/lib/roles";
import { routesForRole } from "@/routes/routeConfig";

const MODULE_DESCRIPTIONS: Record<string, string> = {
  "/portal/siswa": "Kelola data profil, status, dan arsip siswa.",
  "/portal/pendaftaran-kelas": "Daftarkan siswa ke kelas, cek kuota & bentrok jadwal.",
  "/portal/penilaian": "Input nilai, saran level AI, dan validasi keputusan Laoshi.",
  "/portal/asisten-ai": "Tanya FAQ program/jadwal dan cek riwayat respons AI.",
  "/portal/kelola-website": "Edit konten landing page, pratinjau, dan publikasikan.",

};

export default function DashboardPage() {
  const { session, role } = useAuth();

  const shortcuts = useMemo(() => {
    if (!role) return [];
    return routesForRole(role).filter(
      (r) => r.path !== "/" && r.path !== "/portal"
    );
  }, [role]);

  if (!session || !role) return null;

  const academicModules = shortcuts.filter((item) =>
    ["siswa", "pendaftaran", "penilaian", "tindak-lanjut"].some((key) =>
      item.path.includes(key)
    )
  );
  const systemModules = shortcuts.filter(
    (item) => !academicModules.some((m) => m.path === item.path)
  );

  const renderGrid = (items: typeof shortcuts) => (
    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(({ path, label, icon: Icon }) => (
        <Link
          key={path}
          to={path}
          className="group rounded-2xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <Card className="h-full border-border/80 bg-card/90 py-4 transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:bg-accent/35 group-hover:shadow-sm">
            <CardHeader className="flex flex-row items-start gap-3.5 space-y-0 px-4">
              <div className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border bg-background text-foreground shadow-2xs transition-colors group-hover:border-primary/30 group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="size-4" aria-hidden="true" />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="truncate text-sm font-semibold text-foreground">
                    {label}
                  </CardTitle>
                  <ArrowRight
                    className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
                    aria-hidden="true"
                  />
                </div>
                <CardDescription className="line-clamp-2 text-xs leading-relaxed">
                  {MODULE_DESCRIPTIONS[path] ?? `Kelola modul ${label.toLowerCase()}.`}
                </CardDescription>
              </div>
            </CardHeader>
          </Card>
        </Link>
      ))}
    </div>
  );

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {/* Banner Sambutan */}
      <Card className="overflow-hidden border-border/80 bg-gradient-to-br from-card via-card to-muted/35 py-5">
        <CardHeader className="gap-2 px-5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
              Haoxing Mandarin Center
            </span>
            <Badge variant="secondary">{ROLE_LABEL[role]}</Badge>
          </div>

          <CardTitle className="pt-1 text-2xl font-semibold tracking-tight text-foreground">
            Selamat datang, {session.user.fullName}
          </CardTitle>
          <CardDescription className="max-w-3xl text-sm leading-relaxed">
            {ROLE_DESCRIPTION[role]}
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Kelompok 1: Akademik & Operasional Siswa */}
      {academicModules.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between border-b pb-2">
            <h2 className="text-sm font-semibold text-foreground">
              Operasional Siswa & Kelas
            </h2>
            <span className="text-xs text-muted-foreground tabular-nums">
              {academicModules.length} modul
            </span>
          </div>
          {renderGrid(academicModules)}
        </section>
      )}

      {/* Kelompok 2: AI, Website & Aturan */}
      {systemModules.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between border-b pb-2">
            <h2 className="text-sm font-semibold text-foreground">
              AI, Konten & Aturan Sistem
            </h2>
            <span className="text-xs text-muted-foreground tabular-nums">
              {systemModules.length} modul
            </span>
          </div>
          {renderGrid(systemModules)}
        </section>
      )}
    </div>
  );
}