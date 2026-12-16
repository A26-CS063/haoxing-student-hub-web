import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  AtSign,
  BookOpen,
  CheckCircle2,
  Clock,
  Globe2,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Quote,
  Search,
  Star,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { PublicFaqChat } from '@/components/landing/PublicFaqChat';
import { BrandLogo } from '@/components/BrandLogo';
import { ModeToggle } from '@/components/mode-toggle';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/context/AuthContext';
import { useCms } from '@/context/CmsContext';
import { safeImageUrl, toInstagramLink, toWaLink } from '@/lib/cms/links';
import { cn } from '@/lib/utils';
import { publicService } from '@/services/public/publicService';
import type { BenefitIconKey, CmsBenefitItem, CmsHeroStat, CmsTestimonialItem } from '@/types/cms.types';
import type { PublicClassItem, PublicProgramItem } from '@/types/public.types';
import { LayerStackIllustration } from '@/components/landing/LayerStackIlustration';

const EXTERNAL_LINK = {
  target: '_blank',
  rel: 'noopener noreferrer',
} as const;

const BENEFIT_ICONS: Record<BenefitIconKey, LucideIcon> = {
  users: Users,
  clock: Clock,
  book: BookOpen,
};

const isBenefitIconKey = (value: unknown): value is BenefitIconKey =>
  value === 'users' || value === 'clock' || value === 'book';

const DEFAULT_HERO_STATS: CmsHeroStat[] = [];
const DEFAULT_BENEFITS: CmsBenefitItem[] = [];
const DEFAULT_TESTIMONIALS: CmsTestimonialItem[] = [];

interface NavItem {
  href: string;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: '#keunggulan',
    label: 'Keunggulan',
  },
  {
    href: '#program',
    label: 'Program',
  },
  {
    href: '#jadwal',
    label: 'Jadwal',
  },
  {
    href: '#tutor',
    label: 'Laoshi',
  },
  {
    href: '#testimoni',
    label: 'Testimoni',
  },
  {
    href: '#faq',
    label: 'FAQ',
  },
  {
    href: '#kontak',
    label: 'Kontak',
  },
];

interface FaqItem {
  question: string;
  answer: string;
}

const LANDING_FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Bagaimana cara mendaftar dan menentukan level kelas?',
    answer:
      'Calon siswa dapat menghubungi admin melalui WhatsApp untuk konsultasi awal atau mengikuti sesi penempatan level sesuai kemampuan dasar maupun target HSK/percakapan.',
  },
  {
    question: 'Apa perbedaan kelas online dan offline di Haoxing?',
    answer:
      'Kelas offline berlangsung tatap muka dengan pendampingan langsung dari Laoshi, sedangkan kelas online memungkinkan belajar jarak jauh secara interaktif dengan materi yang terstruktur.',
  },
  {
    question: 'Apakah tersedia bimbingan persiapan ujian HSK?',
    answer:
      'Ya, materi dan latihan disusun bertahap agar siswa terbiasa dengan pola soal, kosakata, serta target level yang dibutuhkan.',
  },
  {
    question: 'Bagaimana jika saya ingin menanyakan jadwal atau biaya detail?',
    answer:
      'Silakan klik tombol konsultasi WhatsApp pada program pilihan atau bagian kontak di bawah untuk mendapatkan informasi jadwal dan biaya terbaru.',
  },
];

const HERO_STACK = {
  chipLeft: 'KELAS',
  chipRight: 'HSK',
  noteLabel: 'Latihan',
  noteText: 'Percakapan harian bareng Laoshi dengan umpan balik langsung.',
  badgeTitle: 'Siap ujian HSK',
  badgeSubtitle: 'Naik level bertahap',
} as const;

const SECTION_PAD = 'px-6 py-16 md:px-10 md:py-24';

const BTN = 'h-11 rounded-lg px-6 font-medium';

const CELL = 'rounded-none border-0 border-b border-r shadow-none transition-colors hover:bg-muted/40';

const CELL_GRID = '-mb-px -mr-px grid';

const LOGO_THEMED = 'dark:brightness-0 dark:invert';

const getInitials = (name: string): string =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');

type Point = readonly [number, number];

const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

const fmt = (p: Point): string => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;

const roundedDiamond = (cx: number, cy: number, hw: number, hh: number, round = 0.14): string => {
  const t: Point = [cx, cy - hh];
  const r: Point = [cx + hw, cy];
  const b: Point = [cx, cy + hh];
  const l: Point = [cx - hw, cy];

  const cT = {
    s: lerp(t, l, round),
    e: lerp(t, r, round),
  };
  const cR = {
    s: lerp(r, t, round),
    e: lerp(r, b, round),
  };
  const cB = {
    s: lerp(b, r, round),
    e: lerp(b, l, round),
  };
  const cL = {
    s: lerp(l, b, round),
    e: lerp(l, t, round),
  };
  return [
    `M ${fmt(cT.s)} Q ${fmt(t)} ${fmt(cT.e)}`,
    `L ${fmt(cR.s)} Q ${fmt(r)} ${fmt(cR.e)}`,
    `L ${fmt(cB.s)} Q ${fmt(b)} ${fmt(cB.e)}`,
    `L ${fmt(cL.s)} Q ${fmt(l)} ${fmt(cL.e)} Z`,
  ].join(' ');
};

interface Dot {
  x: number;
  y: number;
  opacity: number;
}

const buildDots = (cx: number, cy: number, hw: number, hh: number): Dot[] => {
  const dots: Dot[] = [];
  const size = 11;
  for (let i = 0; i < size; i += 1) {
    for (let j = 0; j < size; j += 1) {
      const u = (i / (size - 1)) * 2 - 1;
      const v = (j / (size - 1)) * 2 - 1;

      const x = cx + (u - v) * hw * 0.5 * 0.82;
      const y = cy + (u + v) * hh * 0.5 * 0.82;

      dots.push({
        x,
        y,
        opacity: (i * 3 + j * 5) % 4 === 0 ? 1 : 0.35,
      });
    }
  }
  return dots;
};

const STACK_CX = 280;
const STACK_HW = 190;
const STACK_HH = 68;
const MAIN_CY = 215;
const MAIN_THICKNESS = 16;
const MAIN_DOTS = buildDots(STACK_CX, MAIN_CY, STACK_HW, STACK_HH);

const LOWER_LAYER_CY: readonly number[] = [405, 350, 290];

/* ------------------------------------------------------------------ */
/* Komponen layout kecil                                               */
/* ------------------------------------------------------------------ */

interface BandProps {
  id?: string;
  children: ReactNode;
}

function Band({ id, children }: BandProps) {
  return (
    <section
      id={id}

      className="bg-background text-foreground relative scroll-mt-14 overflow-hidden border-b"
    >
      <div className="relative mx-auto max-w-6xl border-x">{children}</div>
    </section>
  );
}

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

interface SectionHeadingProps {
  tag?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}

function SectionHeading({ tag, title, description, action }: SectionHeadingProps) {
  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      <div className="flex max-w-2xl flex-col gap-4">
        {tag && <SectionTag>{tag}</SectionTag>}

        <h2 className="font-heading text-foreground text-3xl font-medium tracking-tighter text-balance md:text-5xl">
          {title}
        </h2>
        {description && (
          <p className="text-muted-foreground max-w-xl text-base leading-relaxed md:text-lg">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Halaman utama                                                       */
/* ------------------------------------------------------------------ */

function formatRupiah(value: string | number | null | undefined): string {
  const numericValue = typeof value === 'number' ? value : Number(value ?? 0);
  if (!Number.isFinite(numericValue)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(numericValue);
}

function buildProgramFeatures(program: PublicProgramItem): string[] {
  const features: string[] = [];
  if (program.availableModes) {
    features.push(`Mode belajar: ${program.availableModes}`);
  }
  if (program.defaultQuota > 0) {
    features.push(`Kuota maksimal ${program.defaultQuota} siswa per kelas`);
  }
  if (program.requiresPretest) {
    features.push('Wajib pre-test penempatan level');
  } else {
    features.push('Tanpa pre-test');
  }
  if (program.requiredHskCert) {
    features.push(`Syarat sertifikat: ${program.requiredHskCert}`);
  }
  if (program.packageComponents) {
    features.push(program.packageComponents);
  }
  return features;
}

export default function LandingPage() {
  const { content } = useCms();
  const { session } = useAuth();
  const { hero, tutors, contact } = content;

  const [selectedProgramType, setSelectedProgramType] = useState<string>('all');
  const [programSearch, setProgramSearch] = useState('');
  const [showAllPrograms, setShowAllPrograms] = useState(false);

  const publicProgramsQuery = useQuery({
    queryKey: ['public', 'programs'],
    queryFn: () => publicService.getPrograms({ isActive: 'true' }),
  });

  const publicPrograms = useMemo(() => publicProgramsQuery.data ?? [], [publicProgramsQuery.data]);

  const programTypes = useMemo(() => {
    const types = new Set<string>();
    for (const program of publicPrograms) {
      if (program.programType) {
        types.add(program.programType);
      }
    }
    return Array.from(types);
  }, [publicPrograms]);

  const filteredPrograms = useMemo(() => {
    const keyword = programSearch.trim().toLowerCase();
    return publicPrograms.filter((program) => {
      if (selectedProgramType !== 'all' && program.programType !== selectedProgramType) {
        return false;
      }
      if (!keyword) return true;
      return (
        program.programName.toLowerCase().includes(keyword) ||
        program.levelCode.toLowerCase().includes(keyword) ||
        program.programType.toLowerCase().includes(keyword)
      );
    });
  }, [publicPrograms, selectedProgramType, programSearch]);

  const displayedPrograms = showAllPrograms ? filteredPrograms : filteredPrograms.slice(0, 6);

  const [publicClasses, setPublicClasses] = useState<PublicClassItem[]>([]);
  const [loadingClasses, setLoadingClasses] = useState<boolean>(true);
  const [classesError, setClassesError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingClasses(true);
    setClassesError(null);

    publicService
      .getClasses({
        page: 1,
        limit: 12,
      })
      .then((res) => {
        if (!active) return;
        setPublicClasses(res.classes ?? []);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setClassesError(err instanceof Error ? err.message : 'Gagal memuat jadwal kelas publik');
      })
      .finally(() => {
        if (active) setLoadingClasses(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const waLink = toWaLink(contact.whatsapp ?? '');
  const igLink = toInstagramLink(contact.instagram ?? '');
  const heroImage = safeImageUrl(hero.imageUrl);

  const heroStats = hero.stats && hero.stats.length > 0 ? hero.stats : DEFAULT_HERO_STATS;
  const floatingBadge = hero.floatingBadge ?? {
    title: '',
    subtitle: '',
  };
  const benefits = content.benefits && content.benefits.length > 0 ? content.benefits : DEFAULT_BENEFITS;
  const opportunity = content.opportunity ?? {
    badge: '',
    title: '',
    description: '',
    ctaLabel: '',
  };
  const testimonials =
    content.testimonials && content.testimonials.length > 0 ? content.testimonials : DEFAULT_TESTIMONIALS;

  return (
    <div className="bg-background text-foreground min-h-svh">
      <header className="bg-background/80 sticky top-0 z-40 border-b backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 border-x px-6">
          <a href="#beranda" aria-label="Beranda">
            <BrandLogo className={cn('h-8', LOGO_THEMED)} />
          </a>

          <nav aria-label="Menu halaman" className="hidden items-center gap-0.5 lg:flex">
            {NAV_ITEMS.map((item) => (
              <Button
                key={item.href}
                asChild
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground"
              >
                <a href={item.href}>{item.label}</a>
              </Button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ModeToggle />

            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="lg:hidden" aria-label="Buka menu">
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72">
                <SheetHeader>
                  <SheetTitle>Menu</SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-1 px-4">
                  {NAV_ITEMS.map((item) => (
                    <SheetClose key={item.href} asChild>
                      <Button asChild variant="ghost" className="justify-start text-base">
                        <a href={item.href}>{item.label}</a>
                      </Button>
                    </SheetClose>
                  ))}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main>
        <Band id="beranda">
          <div
            aria-hidden="true"
            className="bg-primary/20 pointer-events-none absolute -top-32 -right-24 size-[32rem] rounded-full blur-[120px]"
          />

          <div className="relative grid items-center gap-12 px-6 py-16 md:px-10 md:py-24 lg:grid-cols-12">
            <div className="flex flex-col items-start gap-7 lg:col-span-7">
              {(floatingBadge.title || floatingBadge.subtitle) && (
                <Badge
                  variant="outline"
                  className="bg-muted/50 text-muted-foreground gap-2 rounded-full px-3 py-1 text-xs font-normal"
                >
                  <span className="bg-primary size-1.5 rounded-full" aria-hidden="true" />
                  <span className="text-foreground font-medium">{floatingBadge.title}</span>
                  {floatingBadge.subtitle && <span>{floatingBadge.subtitle}</span>}
                </Badge>
              )}

              <h1 className="font-heading text-foreground text-4xl leading-[1.02] font-medium tracking-tighter text-balance sm:text-6xl lg:text-7xl">
                {hero.title}
              </h1>

              {hero.subtitle && (
                <p className="text-muted-foreground max-w-xl text-base leading-relaxed md:text-lg">{hero.subtitle}</p>
              )}

              <div className="flex flex-wrap gap-3">
                {waLink && (
                  <Button asChild size="lg" className={BTN}>
                    <a href={waLink} {...EXTERNAL_LINK}>
                      {hero.ctaLabel || 'Konsultasi via WhatsApp'}
                      <ArrowRight className="ml-1 size-4" />
                    </a>
                  </Button>
                )}
                <Button asChild size="lg" variant="outline" className={BTN}>
                  <a href="#program">Lihat program</a>
                </Button>
              </div>

              {hero.highlights.length > 0 && (
                <ul className="text-muted-foreground flex flex-wrap gap-x-6 gap-y-2 text-sm">
                  {hero.highlights.map((h, i) => (
                    <li key={`${h}-${i}`} className="flex items-center gap-2">
                      <CheckCircle2 className="text-primary size-4 shrink-0" aria-hidden="true" />
                      {h}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="lg:col-span-5">
              <LayerStackIllustration />
            </div>
          </div>

          <div className="relative px-6 pb-16 md:px-10 md:pb-24">
            <Card className="shadow-primary/10 gap-0 overflow-hidden rounded-xl py-0 shadow-2xl">
              <div className="flex items-center gap-2 border-b px-4 py-3">
                <span className="bg-muted-foreground/30 size-2.5 rounded-full" aria-hidden="true" />
                <span className="bg-muted-foreground/30 size-2.5 rounded-full" aria-hidden="true" />
                <span className="bg-muted-foreground/30 size-2.5 rounded-full" aria-hidden="true" />
                <span className="text-muted-foreground ml-2 font-mono text-xs">haoxing / belajar-mandarin</span>
              </div>

              {heroImage ? (
                <img
                  src={heroImage}
                  alt={hero.title || 'Haoxing Mandarin Center'}
                  className="aspect-video w-full object-cover"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="from-primary to-primary/60 flex aspect-video w-full items-center justify-center bg-gradient-to-br"
                >
                  <span className="font-heading text-primary-foreground/25 text-[14rem] leading-none font-medium select-none md:text-[22rem]">
                    好
                  </span>
                </div>
              )}
            </Card>
          </div>

          {heroStats.length > 0 && (
            <div className="relative grid grid-cols-3 divide-x border-t">
              {heroStats.map((stat) => (
                <div key={stat.id} className="flex flex-col gap-1 px-6 py-8 md:px-10">
                  <p className="font-heading text-foreground text-3xl font-medium tracking-tighter md:text-5xl">
                    {stat.value}
                  </p>
                  <p className="text-muted-foreground font-mono text-xs">{stat.label}</p>
                </div>
              ))}
            </div>
          )}
        </Band>

        <Band id="keunggulan">
          <div className={cn(SECTION_PAD, 'pb-12 md:pb-16')}>
            <SectionHeading
              tag="Keunggulan"
              title="Mengapa belajar di Haoxing?"
              description="Metode terstruktur, pendampingan langsung dari Laoshi, dan jadwal yang fleksibel."
            />
          </div>

          {benefits.length > 0 && (
            <div className="overflow-hidden border-t">
              <div className={cn(CELL_GRID, 'md:grid-cols-3')}>
                {benefits.map((item) => {
                  const iconKey: BenefitIconKey = isBenefitIconKey(item.icon) ? item.icon : 'book';
                  const Icon = BENEFIT_ICONS[iconKey];
                  return (
                    <Card key={item.id} className={cn(CELL, 'gap-4 p-2')}>
                      <CardHeader className="gap-4">
                        <div className="bg-muted/50 text-primary flex size-10 items-center justify-center rounded-lg border">
                          <Icon className="size-5" aria-hidden="true" />
                        </div>
                        <CardTitle className="font-heading text-xl font-medium tracking-tight">{item.title}</CardTitle>
                        <CardDescription className="text-sm leading-relaxed">{item.description}</CardDescription>
                      </CardHeader>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </Band>

        {(publicProgramsQuery.isLoading || publicPrograms.length > 0 || publicProgramsQuery.isError) && (
          <Band id="program">
            <div className={cn(SECTION_PAD, 'pb-10 md:pb-12')}>
              <SectionHeading
                tag="Program"
                title="Pilih kelas sesuai tujuanmu"
                description="Dari percakapan sehari-hari sampai persiapan HSK, semua disusun bertahap."
              />

              {publicPrograms.length > 0 && (
                <div className="mt-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={selectedProgramType === 'all' ? 'default' : 'outline'}
                      className="rounded-none capitalize"
                      onClick={() => {
                        setSelectedProgramType('all');
                        setShowAllPrograms(false);
                      }}
                    >
                      Semua ({publicPrograms.length})
                    </Button>
                    {programTypes.map((programType) => (
                      <Button
                        key={programType}
                        type="button"
                        size="sm"
                        variant={selectedProgramType === programType ? 'default' : 'outline'}
                        className="rounded-none capitalize"
                        onClick={() => {
                          setSelectedProgramType(programType);
                          setShowAllPrograms(false);
                        }}
                      >
                        {programType}
                      </Button>
                    ))}
                  </div>

                  {publicPrograms.length > 6 && (
                    <div className="relative w-full sm:w-64">
                      <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                      <Input
                        type="text"
                        value={programSearch}
                        onChange={(event) => {
                          setProgramSearch(event.target.value);
                          setShowAllPrograms(false);
                        }}
                        placeholder="Cari program atau level..."
                        className="rounded-none pl-9"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {publicProgramsQuery.isError ? (
              <div className={cn(SECTION_PAD, 'pt-0')}>
                <Alert variant="destructive">
                  <AlertDescription>
                    Gagal memuat daftar program dari server. Silakan muat ulang halaman.
                  </AlertDescription>
                </Alert>
              </div>
            ) : publicProgramsQuery.isLoading ? (
              <div className="overflow-hidden border-t">
                <div className={cn(CELL_GRID, 'md:grid-cols-2 lg:grid-cols-3')}>
                  {Array.from({ length: 3 }).map((_, index) => (
                    <Card key={`prog-skel-${index}`} className={cn(CELL, 'gap-4 p-8')}>
                      <Skeleton className="h-5 w-24 rounded-none" />
                      <Skeleton className="h-8 w-3/4 rounded-none" />
                      <Skeleton className="h-9 w-1/2 rounded-none" />
                      <Separator />
                      <Skeleton className="h-4 w-full rounded-none" />
                      <Skeleton className="h-4 w-5/6 rounded-none" />
                    </Card>
                  ))}
                </div>
              </div>
            ) : filteredPrograms.length === 0 ? (
              <div className={cn(SECTION_PAD, 'border-t pt-12 text-center')}>
                <p className="text-muted-foreground text-sm">Tidak ada program yang cocok dengan pencarian.</p>
              </div>
            ) : (
              <>
                <div className="overflow-hidden border-t">
                  <div className={cn(CELL_GRID, 'md:grid-cols-2 lg:grid-cols-3')}>
                    {displayedPrograms.map((program) => {
                      const features = buildProgramFeatures(program);
                      const link = toWaLink(
                        contact.whatsapp ?? '',
                        `Halo, saya ingin bertanya tentang program ${program.programName} (${program.levelCode}).`,
                      );
                      return (
                        <Card key={program.programId} className={cn(CELL, 'gap-0 py-0')}>
                          <CardHeader className="gap-3 px-8 pt-8">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant="outline" className="w-fit font-mono text-xs font-normal capitalize">
                                {program.programType}
                              </Badge>
                              <Badge variant="secondary" className="w-fit font-mono text-xs font-normal">
                                {program.levelCode}
                              </Badge>
                            </div>
                            <CardTitle className="font-heading text-2xl font-medium tracking-tight">
                              {program.programName}
                            </CardTitle>
                            <CardDescription className="text-xs">
                              {program.sessionCount} sesi kelas • Mode {program.availableModes}
                            </CardDescription>
                          </CardHeader>

                          <CardContent className="px-8 pt-6">
                            <p className="font-heading text-3xl font-medium tracking-tighter">
                              {formatRupiah(program.priceIdr)}
                            </p>
                            <p className="text-muted-foreground mt-1 text-xs">
                              {program.sessionCount} pertemuan / program
                            </p>
                          </CardContent>

                          {features.length > 0 && (
                            <CardContent className="flex-1 px-8 pt-6">
                              <Separator className="mb-5" />
                              <ul className="flex flex-col gap-3 text-sm">
                                {features.map((featureText, featureIndex) => (
                                  <li
                                    key={`${program.programId}-feat-${featureIndex}`}
                                    className="flex items-start gap-2.5"
                                  >
                                    <CheckCircle2 className="text-primary mt-0.5 size-4 shrink-0" aria-hidden="true" />
                                    <span className="text-muted-foreground">{featureText}</span>
                                  </li>
                                ))}
                              </ul>
                            </CardContent>
                          )}

                          <CardFooter className="px-8 pt-8 pb-8">
                            {link && (
                              <Button asChild variant="outline" className={cn(BTN, 'w-full')}>
                                <a href={link} {...EXTERNAL_LINK}>
                                  Cek jadwal & daftar
                                  <ArrowRight className="ml-1 size-4" />
                                </a>
                              </Button>
                            )}
                          </CardFooter>
                        </Card>
                      );
                    })}
                  </div>
                </div>

                {filteredPrograms.length > 6 && (
                  <div className="flex justify-center border-t py-6">
                    <Button
                      type="button"
                      variant="outline"
                      className={BTN}
                      onClick={() => setShowAllPrograms((prev) => !prev)}
                    >
                      {showAllPrograms ? 'Tampilkan lebih sedikit' : `Lihat semua program (${filteredPrograms.length})`}
                    </Button>
                  </div>
                )}
              </>
            )}
          </Band>
        )}

        <Band id="jadwal">
          <div className={SECTION_PAD}>
            <SectionHeading
              tag="Jadwal aktif"
              title="Jadwal kelas yang sedang dibuka"
              description="Jam belajar, pengajar, dan sisa kuota, diambil langsung dari sistem."
              action={
                <Badge variant="outline" className="w-fit gap-2 font-mono text-xs font-normal">
                  <span className="relative flex size-2">
                    <span className="bg-primary/60 absolute inline-flex size-full animate-ping rounded-full" />
                    <span className="bg-primary relative inline-flex size-2 rounded-full" />
                  </span>
                  Informasi Jadwal
                </Badge>
              }
            />

            {classesError && (
              <Alert variant="destructive" className="mt-8">
                <AlertDescription>{classesError}</AlertDescription>
              </Alert>
            )}

            <Card className="mt-12 overflow-hidden rounded-xl py-0 shadow-none">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="px-5 py-3 font-mono text-xs">Program & kelompok</TableHead>
                    <TableHead className="px-5 font-mono text-xs">Periode</TableHead>
                    <TableHead className="px-5 font-mono text-xs">Jam</TableHead>
                    <TableHead className="px-5 font-mono text-xs">Laoshi</TableHead>
                    <TableHead className="px-5 font-mono text-xs">Kuota</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingClasses ? (
                    Array.from(
                      {
                        length: 3,
                      },
                      (_, rowIdx) => (
                        <TableRow key={`skeleton-${rowIdx}`}>
                          {Array.from(
                            {
                              length: 5,
                            },
                            (_, cellIdx) => (
                              <TableCell key={cellIdx} className="px-5 py-4">
                                <Skeleton className="h-5 w-full max-w-28" />
                              </TableCell>
                            ),
                          )}
                        </TableRow>
                      ),
                    )
                  ) : publicClasses.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-muted-foreground px-5 py-10 text-center">
                        Belum ada jadwal kelas aktif untuk ditampilkan.
                      </TableCell>
                    </TableRow>
                  ) : (
                    publicClasses.map((cls) => (
                      <TableRow key={cls.classId}>
                        <TableCell className="px-5 py-4">
                          <div className="font-medium">{cls.program.programName}</div>
                          <div className="text-muted-foreground text-xs">
                            {cls.groupName} · {cls.program.levelCode}
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground px-5">{cls.period.month}</TableCell>
                        <TableCell className="px-5 font-mono text-sm tabular-nums">
                          {cls.startTime} – {cls.endTime}
                        </TableCell>
                        <TableCell className="px-5">{cls.teacher.name}</TableCell>
                        <TableCell className="px-5">
                          <Badge
                            variant="outline"
                            className={cn(
                              'font-mono text-xs font-normal',
                              cls.isFull
                                ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300',
                            )}
                          >
                            {cls.isFull ? 'Penuh' : `Sisa ${cls.remainingQuota}`}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          </div>
        </Band>

        {(opportunity.badge || opportunity.title || opportunity.description || opportunity.ctaLabel) && (
          <Band>
            <div
              aria-hidden="true"
              className="bg-primary/15 pointer-events-none absolute -bottom-40 left-1/2 size-[28rem] -translate-x-1/2 rounded-full blur-[120px]"
            />
            <div className={cn(SECTION_PAD, 'relative grid items-center gap-8 md:grid-cols-12')}>
              <div className="flex flex-col items-start gap-4 md:col-span-8">
                {opportunity.badge && (
                  <Badge
                    variant="outline"
                    className="bg-muted/50 text-muted-foreground gap-1.5 rounded-full font-normal"
                  >
                    <Globe2 className="text-primary size-3.5" aria-hidden="true" />
                    {opportunity.badge}
                  </Badge>
                )}
                {opportunity.title && (
                  <h2 className="font-heading text-foreground text-3xl font-medium tracking-tighter text-balance md:text-5xl">
                    {opportunity.title}
                  </h2>
                )}
                {opportunity.description && (
                  <p className="text-muted-foreground max-w-prose text-base leading-relaxed">
                    {opportunity.description}
                  </p>
                )}
              </div>
              <div className="flex md:col-span-4 md:justify-end">
                {waLink && opportunity.ctaLabel && (
                  <Button asChild size="lg" className={BTN}>
                    <a href={waLink} {...EXTERNAL_LINK}>
                      {opportunity.ctaLabel}
                      <ArrowRight className="ml-1 size-4" />
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </Band>
        )}

        {tutors.length > 0 && (
          <Band id="tutor">
            <div className={cn(SECTION_PAD, 'pb-12 md:pb-16')}>
              <SectionHeading
                tag="Tim pengajar"
                title="Laoshi profesional & berpengalaman"
                description="Belajar langsung dari pengajar yang paham cara membuat Mandarin terasa mudah."
              />
            </div>

            <div className="overflow-hidden border-t">
              <div className={cn(CELL_GRID, 'md:grid-cols-2 lg:grid-cols-3')}>
                {tutors.map((t, idx) => {
                  const tutorPhoto = safeImageUrl(t.photoUrl);
                  return (
                    <Card key={t.id || `tut-${idx}`} className={cn(CELL, 'gap-5 p-2')}>
                      <CardHeader className="flex-row items-center gap-4">
                        <Avatar className="size-14 border">
                          {tutorPhoto && <AvatarImage src={tutorPhoto} alt={t.name} />}
                          <AvatarFallback className="bg-primary/10 text-primary font-medium">
                            {getInitials(t.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col items-start gap-1.5">
                          <CardTitle className="font-heading text-lg font-medium tracking-tight">{t.name}</CardTitle>
                          <Badge variant="outline" className="font-mono text-xs font-normal">
                            {t.mode === 'online' ? 'Kelas online' : 'Kelas offline'}
                          </Badge>
                        </div>
                      </CardHeader>
                      {t.credentials.length > 0 && (
                        <CardContent>
                          <ul className="text-muted-foreground flex flex-col gap-2.5 text-sm">
                            {t.credentials.map((c, i) => (
                              <li key={`${c}-${i}`} className="flex items-start gap-2.5">
                                <Star className="fill-primary text-primary mt-1 size-3.5 shrink-0" aria-hidden="true" />
                                <span>{c}</span>
                              </li>
                            ))}
                          </ul>
                        </CardContent>
                      )}
                    </Card>
                  );
                })}
              </div>
            </div>
          </Band>
        )}

        {testimonials.length > 0 && (
          <Band id="testimoni">
            <div className={cn(SECTION_PAD, 'pb-12 md:pb-16')}>
              <SectionHeading
                tag="Testimoni"
                title="Apa kata siswa kami"
                description="Pengalaman nyata dari mereka yang sudah belajar bareng Haoxing."
              />
            </div>

            <div className="overflow-hidden border-t">
              <div className={cn(CELL_GRID, 'md:grid-cols-3')}>
                {testimonials.map((item) => {
                  const avatar = safeImageUrl(
                    (
                      item as {
                        avatarUrl?: string;
                      }
                    ).avatarUrl,
                  );
                  return (
                    <Card key={item.id} className={cn(CELL, 'justify-between gap-6 p-2')}>
                      <CardContent className="flex flex-col gap-4">
                        <Quote className="text-primary size-6" aria-hidden="true" />
                        <p className="text-foreground/85 text-sm leading-relaxed">{item.quote}</p>
                      </CardContent>
                      <CardFooter className="gap-3">
                        <Avatar className="size-10 border">
                          {avatar && <AvatarImage src={avatar} alt={item.name} />}
                          <AvatarFallback className="bg-primary/10 text-primary text-sm font-medium">
                            {getInitials(item.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{item.name}</p>
                          <p className="text-muted-foreground text-xs">{item.roleOrProgram ?? ''}</p>
                        </div>
                      </CardFooter>
                    </Card>
                  );
                })}
              </div>
            </div>
          </Band>
        )}

        <Band id="faq">
          <div className={cn(SECTION_PAD, 'grid gap-12 lg:grid-cols-12')}>
            <div className="flex flex-col gap-10 lg:col-span-7">
              <SectionHeading
                tag="FAQ"
                title="Pertanyaan yang sering ditanyakan"
                description="Seputar pendaftaran, sistem kelas, dan program belajar."
              />
              <Accordion type="single" collapsible defaultValue="faq-0" className="w-full">
                {LANDING_FAQ_ITEMS.map((item, idx) => (
                  <AccordionItem key={item.question} value={`faq-${idx}`}>
                    <AccordionTrigger className="py-5 text-left text-base font-medium hover:no-underline">
                      {item.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground text-sm leading-relaxed">
                      {item.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>

            <div className="lg:col-span-5">
              <PublicFaqChat waLink={waLink} />
            </div>
          </div>
        </Band>

        <Band id="kontak">
          <div
            aria-hidden="true"
            className="bg-primary/15 pointer-events-none absolute -bottom-48 -left-24 size-[30rem] rounded-full blur-[120px]"
          />

          <div className={cn(SECTION_PAD, 'relative flex flex-col gap-8 md:flex-row md:items-end md:justify-between')}>
            <div className="flex max-w-2xl flex-col gap-4">
              <SectionTag>Konsultasi gratis</SectionTag>
              <h2 className="font-heading text-foreground text-4xl font-medium tracking-tighter text-balance md:text-6xl">
                Siap mulai belajar Mandarin?
              </h2>
              <p className="text-muted-foreground max-w-xl text-base leading-relaxed md:text-lg">
                Ceritakan target belajarmu, admin kami bantu pilih level dan jadwal yang paling cocok.
              </p>
            </div>
            {waLink && (
              <Button asChild size="lg" className={BTN}>
                <a href={waLink} {...EXTERNAL_LINK}>
                  Chat admin via WhatsApp
                  <ArrowRight className="ml-1 size-4" />
                </a>
              </Button>
            )}
          </div>

          <div className="relative grid gap-10 border-t px-6 py-12 md:grid-cols-12 md:px-10">
            <div className="flex flex-col gap-4 md:col-span-5">
              <BrandLogo className={cn('h-8 w-fit', LOGO_THEMED)} />
              <p className="text-muted-foreground max-w-xs text-sm leading-relaxed">
                Kursus bahasa Mandarin dengan Laoshi berpengalaman, online maupun offline.
              </p>
            </div>

            <nav aria-label="Menu footer" className="md:col-span-3">
              <p className="text-muted-foreground mb-4 font-mono text-xs">Navigasi</p>
              <ul className="flex flex-col gap-2.5">
                {NAV_ITEMS.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      className="text-muted-foreground hover:text-foreground text-sm transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="md:col-span-4">
              <p className="text-muted-foreground mb-4 font-mono text-xs">Kontak</p>
              <ul className="text-foreground/85 flex flex-col gap-3 text-sm">
                {contact.address && (
                  <li className="flex items-start gap-3">
                    <MapPin className="text-primary mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <span>{contact.address}</span>
                  </li>
                )}
                {contact.whatsapp && (
                  <li className="flex items-center gap-3">
                    <Phone className="text-primary size-4 shrink-0" aria-hidden="true" />
                    <span>{contact.whatsapp}</span>
                  </li>
                )}
                {contact.instagram && (
                  <li className="flex items-center gap-3">
                    <AtSign className="text-primary size-4 shrink-0" aria-hidden="true" />
                    {igLink ? (
                      <a href={igLink} {...EXTERNAL_LINK} className="underline-offset-4 hover:underline">
                        {contact.instagram.replace(/^@/, '')}
                      </a>
                    ) : (
                      <span>{contact.instagram.replace(/^@/, '')}</span>
                    )}
                  </li>
                )}
              </ul>
            </div>
          </div>

          <Separator />
          <p className="text-muted-foreground relative px-6 py-6 text-xs md:px-10">
            &copy; {new Date().getFullYear()} Haoxing Mandarin Center. Hak cipta dilindungi.
          </p>
        </Band>
      </main>

      {waLink && (
        <Button
          asChild
          size="lg"
          className="shadow-primary/30 fixed right-6 bottom-6 z-50 h-12 gap-2 rounded-full px-5 font-medium shadow-lg"
        >
          <a href={waLink} {...EXTERNAL_LINK} aria-label="Chat Admin via WhatsApp">
            <MessageCircle className="size-5" aria-hidden="true" />
            <span className="hidden sm:inline">Chat admin</span>
          </a>
        </Button>
      )}
    </div>
  );
}
