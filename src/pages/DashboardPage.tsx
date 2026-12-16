import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/context/AuthContext';
import { ROLE_DESCRIPTION, ROLE_LABEL } from '@/lib/roles';
import { NAV_GROUP_ORDER, routesForRole, type AppRoute, type NavGroup } from '@/routes/routeConfig';

const MODULE_DESCRIPTIONS: Record<string, string> = {
  '/portal/siswa': 'Kelola data profil, status, dan arsip siswa.',
  '/portal/pendaftaran-kelas': 'Daftarkan siswa ke kelas, cek kuota & bentrok jadwal.',
  '/portal/kelas': 'Atur jadwal kelas, pengajar, ruangan, dan daftar siswa.',
  '/portal/penilaian': 'Input nilai, saran level AI, dan validasi keputusan Laoshi.',
  '/portal/program': 'Kelola daftar program belajar dan jadwal sesi.',
  '/portal/keuangan': 'Pantau dan kelola transaksi serta laporan keuangan.',
  '/portal/ulasan': 'Lihat dan kelola ulasan serta testimoni siswa.',
  '/portal/asisten-ai': 'Tanya FAQ program/jadwal dan cek riwayat respons AI.',
  '/portal/rekomendasi-level': 'Uji coba simulasi prediksi level berdasarkan skor pre-test, listening, dan grammar.',
  '/portal/cms': 'Edit konten landing page, pratinjau, dan publikasikan.',
};

const CELL = 'rounded-none border-0 border-b border-r shadow-none transition-colors hover:bg-muted/40';

const CELL_GRID = '-mb-px -mr-px grid';

interface SectionTagProps {
  children: ReactNode;
}

function SectionTag({ children }: SectionTagProps) {
  return (
    <span className="text-muted-foreground inline-flex items-center gap-2 font-mono text-xs">
      <span className="bg-primary size-1.5 rounded-[2px]" aria-hidden="true" />
      {children}
    </span>
  );
}

interface ModuleSection {
  title: NavGroup;
  items: AppRoute[];
}

export default function DashboardPage() {
  const { session, role } = useAuth();

  const groupedSections = useMemo<ModuleSection[]>(() => {
    if (!role) return [];

    const shortcuts = routesForRole(role).filter((r) => r.path !== '/' && r.path !== '/portal');

    const map = new Map<NavGroup, AppRoute[]>();
    for (const item of shortcuts) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }

    return NAV_GROUP_ORDER.filter((group) => (map.get(group)?.length ?? 0) > 0).map((title) => ({
      title,
      items: map.get(title) ?? [],
    }));
  }, [role]);

  if (!session || !role) return null;

  const totalModules = groupedSections.reduce((sum, section) => sum + section.items.length, 0);

  return (
    <div className="w-full">
      <div className="bg-background text-foreground overflow-hidden">
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="bg-primary/15 pointer-events-none absolute -top-28 -right-20 size-[24rem] rounded-full blur-[100px]"
          />

          <div className="relative flex flex-col gap-4 px-6 py-8 md:px-10 md:py-12">
            <div className="flex flex-wrap items-center gap-3">
              <SectionTag>Haoxing Mandarin Center</SectionTag>

              <Badge variant="outline" className="font-mono text-xs font-normal">
                {ROLE_LABEL[role]}
              </Badge>
            </div>

            <h1 className="font-heading text-foreground text-3xl font-medium tracking-tighter text-balance md:text-5xl">
              Selamat datang, {session.user.fullName}
            </h1>

            <p className="text-muted-foreground max-w-2xl text-sm leading-relaxed md:text-base">
              {ROLE_DESCRIPTION[role]}
            </p>
          </div>

          <div className="relative grid grid-cols-2 divide-x border-t">
            <div className="flex flex-col gap-1 px-6 py-6 md:px-10">
              <p className="font-heading text-foreground text-3xl font-medium tracking-tighter md:text-4xl">
                {totalModules}
              </p>
              <p className="text-muted-foreground font-mono text-xs">Modul tersedia</p>
            </div>
            <div className="flex flex-col gap-1 px-6 py-6 md:px-10">
              <p className="font-heading text-foreground text-3xl font-medium tracking-tighter md:text-4xl">
                {groupedSections.length}
              </p>
              <p className="text-muted-foreground font-mono text-xs">Kelompok menu</p>
            </div>
          </div>
        </section>

        {groupedSections.length === 0 ? (
          <div className="text-muted-foreground border-t px-6 py-10 text-center text-sm md:px-10">
            Belum ada modul yang tersedia untuk peran ini.
          </div>
        ) : (
          groupedSections.map((section) => (
            <section key={section.title}>
              <div className="flex items-center justify-between gap-3 border-t px-6 py-4 md:px-10">
                <SectionTag>{section.title}</SectionTag>
                <Badge variant="outline" className="text-muted-foreground font-mono text-xs font-normal">
                  {section.items.length} modul
                </Badge>
              </div>

              <div className="overflow-hidden border-t">
                <div className={`${CELL_GRID} sm:grid-cols-2 lg:grid-cols-3`}>
                  {section.items.map(({ path, label, icon: Icon }) => (
                    <Link
                      key={path}
                      to={path}

                      className="group focus-visible:ring-ring/50 block h-full outline-none focus-visible:ring-2 focus-visible:ring-inset"
                    >
                      <Card className={`${CELL} h-full gap-0 py-6`}>
                        <CardHeader className="flex flex-row items-start gap-4 px-6">
                          <div className="bg-muted/50 text-primary group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground flex size-10 shrink-0 items-center justify-center rounded-lg border transition-colors">
                            <Icon className="size-5" aria-hidden="true" />
                          </div>

                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <CardTitle className="font-heading truncate text-base font-medium tracking-tight">
                                {label}
                              </CardTitle>
                              <ArrowRight
                                className="text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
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
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
