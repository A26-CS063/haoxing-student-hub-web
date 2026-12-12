import { useEffect, useState } from "react";
import {
  ArrowRight,
  AtSign,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock,
  Globe2,
  MapPin,
  MessageCircle,
  Phone,
  Quote,
  Star,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";

import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useCms } from "@/context/CmsContext";
import { safeImageUrl, toInstagramLink, toWaLink } from "@/lib/cms/links";
import { cn } from "@/lib/utils";
import { publicService } from "@/services/public/publicService";
import type {
  BenefitIconKey,
  CmsBenefitItem,
  CmsHeroStat,
  CmsTestimonialItem,
} from "@/types/cms.types";
import type { PublicClassItem } from "@/types/public.types";

const WA_TARGET = { target: "_blank", rel: "noopener noreferrer" } as const;

const BENEFIT_ICONS: Record<BenefitIconKey, typeof Users> = {
  users: Users,
  clock: Clock,
  book: BookOpen,
};

const DEFAULT_HERO_STATS: CmsHeroStat[] = [];
const DEFAULT_BENEFITS: CmsBenefitItem[] = [];
const DEFAULT_TESTIMONIALS: CmsTestimonialItem[] = [];

interface FaqItem {
  question: string;
  answer: string;
}

const LANDING_FAQ_ITEMS: FaqItem[] = [
  {
    question: "Bagaimana cara mendaftar dan menentukan level kelas?",
    answer:
      "Calon siswa dapat menghubungi admin melalui WhatsApp untuk konsultasi awal atau mengikuti sesi penempatan level sesuai kemampuan dasar maupun target HSK/percakapan.",
  },
  {
    question: "Apa perbedaan kelas online dan offline di Haoxing?",
    answer:
      "Kelas offline berlangsung tatap muka dengan pendampingan langsung dari Laoshi, sedangkan kelas online memungkinkan belajar jarak jauh secara interaktif dengan materi yang terstruktur.",
  },
  {
    question: "Apakah tersedia bimbingan persiapan ujian HSK?",
    answer:
      "Ya, materi dan latihan disusun bertahap agar siswa terbiasa dengan pola soal, kosakata, serta target level yang dibutuhkan.",
  },
  {
    question: "Bagaimana jika saya ingin menanyakan jadwal atau biaya detail?",
    answer:
      "Silakan klik tombol konsultasi WhatsApp pada program pilihan atau bagian kontak di bawah untuk mendapatkan informasi jadwal dan biaya terbaru.",
  },
];

export default function LandingPage() {
  const { content } = useCms();
  const { session } = useAuth();
  const { hero, programs, tutors, contact } = content;
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Jadwal kelas publik dari /api/v1/public/classes
  const [publicClasses, setPublicClasses] = useState<PublicClassItem[]>([]);
  const [loadingClasses, setLoadingClasses] = useState<boolean>(true);
  const [classesError, setClassesError] = useState<string | null>(null);

  // Form tanya FAQ publik ke /api/v1/public/faq
  const [faqQuestion, setFaqQuestion] = useState<string>("");
  const [faqName, setFaqName] = useState<string>("");
  const [faqEmail, setFaqEmail] = useState<string>("");
  const [submittingFaq, setSubmittingFaq] = useState<boolean>(false);
  const [faqSuccess, setFaqSuccess] = useState<string | null>(null);
  const [faqError, setFaqError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingClasses(true);
    setClassesError(null);

    publicService
      .getClasses({ page: 1, limit: 12 })
      .then((res) => {
        if (!active) return;
        setPublicClasses(res.classes ?? []);
      })
      .catch((err) => {
        if (!active) return;
        setClassesError(
          err instanceof Error ? err.message : "Gagal memuat jadwal kelas publik",
        );
      })
      .finally(() => {
        if (active) setLoadingClasses(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleFaqSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqQuestion.trim()) return;

    setSubmittingFaq(true);
    setFaqSuccess(null);
    setFaqError(null);

    try {
      await publicService.askFaq({
        question: faqQuestion.trim(),
        ...(faqName.trim() ? { name: faqName.trim() } : {}),
        ...(faqEmail.trim() ? { email: faqEmail.trim() } : {}),
      });
      setFaqQuestion("");
      setFaqSuccess("Pertanyaan Anda berhasil dikirim ke tim Haoxing.");
    } catch (err) {
      setFaqError(
        err instanceof Error ? err.message : "Gagal mengirim pertanyaan FAQ",
      );
    } finally {
      setSubmittingFaq(false);
    }
  };

  const waLink = toWaLink(contact.whatsapp ?? "");
  const igLink = toInstagramLink(contact.instagram ?? "");
  const heroImage = safeImageUrl(hero.imageUrl);

  const heroStats =
    hero.stats && hero.stats.length > 0 ? hero.stats : DEFAULT_HERO_STATS;

  const floatingBadge = hero.floatingBadge ?? {
    title: "",
    subtitle: "",
  };

  const benefits =
    content.benefits && content.benefits.length > 0
      ? content.benefits
      : DEFAULT_BENEFITS;

  const opportunity = content.opportunity ?? {
    badge: "",
    title: "",
    description: "",
    ctaLabel: "",
  };

  const testimonials =
    content.testimonials && content.testimonials.length > 0
      ? content.testimonials
      : DEFAULT_TESTIMONIALS;

  return (
    <div className="min-h-svh bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
          <a href="#beranda" aria-label="Beranda">
            <BrandLogo className="h-9" />
          </a>
          <nav
            aria-label="Menu halaman"
            className="hidden items-center gap-7 text-sm font-bold text-primary md:flex"
          >
            <a href="#keunggulan" className="underline-offset-4 hover:underline">
              Keunggulan
            </a>
            <a href="#program" className="underline-offset-4 hover:underline">
              Program
            </a>
            <a href="#jadwal" className="underline-offset-4 hover:underline">
              Jadwal
            </a>
            <a href="#tutor" className="underline-offset-4 hover:underline">
              Laoshi
            </a>
            <a href="#testimoni" className="underline-offset-4 hover:underline">
              Testimoni
            </a>
            <a href="#faq" className="underline-offset-4 hover:underline">
              FAQ
            </a>
            <a href="#kontak" className="underline-offset-4 hover:underline">
              Kontak
            </a>
          </nav>
          <Button asChild className="rounded-full">
            <Link to="/portal">{session ? "Buka Portal" : "Masuk Portal"}</Link>
          </Button>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section id="beranda" className="scroll-mt-20 overflow-hidden">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-14 md:py-20 lg:grid-cols-12">
            <div className="flex flex-col items-start gap-6 lg:col-span-7">
              <h1 className="font-heading text-4xl font-semibold uppercase leading-[1.08] tracking-tight text-primary sm:text-5xl md:text-6xl">
                {hero.title}
              </h1>

              {hero.subtitle && (
                <p className="max-w-prose text-base leading-relaxed text-primary/80 md:text-lg">
                  {hero.subtitle}
                </p>
              )}

              <div className="flex flex-wrap gap-3 pt-1">
                {waLink && (
                  <Button
                    asChild
                    size="lg"
                    className="rounded-full bg-brand-peach px-7 font-bold text-primary shadow-sm hover:bg-brand-peach/90"
                  >
                    <a href={waLink} {...WA_TARGET}>
                      {hero.ctaLabel || "Konsultasi via WhatsApp"}
                      <ArrowRight className="ml-1 size-4" />
                    </a>
                  </Button>
                )}
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="rounded-full border-primary/30 px-7 font-bold text-primary"
                >
                  <a href="#program">Lihat Program Kami</a>
                </Button>
              </div>

              {hero.highlights.length > 0 && (
                <ul className="flex flex-wrap gap-x-4 gap-y-2 pt-2 text-sm font-medium text-muted-foreground">
                  {hero.highlights.map((h, i) => (
                    <li key={`${h}-${i}`} className="flex items-center gap-2">
                      <CheckCircle2
                        className="size-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      {h}
                    </li>
                  ))}
                </ul>
              )}

              {/* Hero Stats */}
              {heroStats.length > 0 && (
                <div className="mt-2 grid w-full grid-cols-3 gap-4 border-t pt-6">
                  {heroStats.map((stat) => (
                    <div key={stat.id}>
                      <p className="font-heading text-2xl font-bold text-primary md:text-3xl">
                        {stat.value}
                      </p>
                      <p className="text-xs text-muted-foreground md:text-sm">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Hero Visual */}
            <div className="relative lg:col-span-5">
              {heroImage ? (
                <img
                  src={heroImage}
                  alt={hero.title || "Haoxing Mandarin Center"}
                  className="aspect-4/5 w-full rounded-[2.5rem] object-cover shadow-lg"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="relative flex aspect-4/5 w-full flex-col items-center justify-center overflow-hidden rounded-[2.5rem] bg-primary p-8 shadow-lg"
                >
                  <span className="select-none font-heading text-[13rem] font-medium leading-none text-brand-peach/25">
                    好
                  </span>
                </div>
              )}

              {/* Floating Badge */}
              {(floatingBadge.title || floatingBadge.subtitle) && (
                <div className="absolute -bottom-5 left-4 right-4 rounded-2xl border bg-card/95 p-4 shadow-md backdrop-blur sm:left-6 sm:right-auto sm:max-w-xs">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-peach text-primary">
                      <Award className="size-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-primary">
                        {floatingBadge.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {floatingBadge.subtitle}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Keunggulan */}
        <section id="keunggulan" className="scroll-mt-20 border-t bg-brand-beige/35">
          <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-widest text-primary/70">
                Keunggulan Metode Kami
              </span>
              <h2 className="mt-2 font-heading text-3xl font-semibold uppercase tracking-tight text-primary md:text-4xl">
                Mengapa Belajar di Haoxing?
              </h2>
              <p className="mt-3 text-sm text-muted-foreground md:text-base" />
            </div>

            {benefits.length > 0 && (
              <div className="mt-12 grid gap-6 md:grid-cols-3">
                {benefits.map((item) => {
                  const iconKey: BenefitIconKey =
                    item.icon === "users" ||
                    item.icon === "clock" ||
                    item.icon === "book"
                      ? item.icon
                      : "book";
                  const Icon = BENEFIT_ICONS[iconKey] ?? BookOpen;
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col gap-4 rounded-3xl border bg-card p-7 shadow-sm transition-shadow hover:shadow-md"
                    >
                      <div className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                        <Icon className="size-6" aria-hidden="true" />
                      </div>
                      <h3 className="font-heading text-xl font-semibold text-primary">
                        {item.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Program Kelas */}
        {programs.length > 0 && (
          <section id="program" className="scroll-mt-20 border-t">
            <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-primary/70">
                    Pilihan Kelas
                  </span>
                  <h2 className="mt-2 font-heading text-3xl font-semibold uppercase tracking-tight text-primary md:text-4xl">
                    Program Kelas Haoxing
                  </h2>
                </div>
                <p className="max-w-md text-sm text-muted-foreground" />
              </div>

              <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {programs.map((p, idx) => {
                  const programImage = safeImageUrl(p.imageUrl);
                  const link = toWaLink(
                    contact.whatsapp ?? "",
                    p.name ? `Halo, saya ingin bertanya tentang program ${p.name}.` : "",
                  );
                  return (
                    <article
                      key={p.id || `prog-${idx}`}
                      className="flex flex-col gap-4 rounded-3xl border bg-card p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
                    >
                      {programImage && (
                        <img
                          src={programImage}
                          alt={p.name}
                          className="h-44 w-full rounded-2xl object-cover"
                        />
                      )}

                      {p.tag && (
                        <span className="w-fit rounded-full bg-brand-beige px-3.5 py-1 text-xs font-bold text-primary">
                          {p.tag}
                        </span>
                      )}

                      <h3 className="font-heading text-xl font-semibold text-primary">
                        {p.name}
                      </h3>
                      {p.description && (
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {p.description}
                        </p>
                      )}

                      {p.features.length > 0 && (
                        <ul className="flex flex-col gap-2.5 border-t pt-4 text-sm">
                          {p.features.map((f, i) => (
                            <li key={`${f}-${i}`} className="flex items-start gap-2.5">
                              <CheckCircle2
                                className="mt-0.5 size-4 shrink-0 text-primary"
                                aria-hidden="true"
                              />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      <div className="mt-auto flex flex-col gap-3 pt-4">
                        {p.priceLabel && (
                          <div className="rounded-2xl bg-primary px-5 py-4 text-primary-foreground">
                            <p className="font-heading text-xl font-semibold">
                              {p.priceLabel}
                            </p>
                            {p.priceNote && (
                              <p className="mt-0.5 text-xs text-brand-beige">
                                {p.priceNote}
                              </p>
                            )}
                          </div>
                        )}
                        {link && (
                          <Button
                            asChild
                            variant="outline"
                            className="w-full rounded-full border-primary/30 font-bold text-primary hover:bg-primary hover:text-primary-foreground"
                          >
                            <a href={link} {...WA_TARGET}>
                              Cek Jadwal & Daftar <ArrowRight className="ml-1 size-4" />
                            </a>
                          </Button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Jadwal Kelas Aktif (Public API) */}
        <section id="jadwal" className="scroll-mt-20 border-t bg-brand-beige/20">
          <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary/70">
                  <CalendarClock className="size-3.5" aria-hidden="true" />
                  Jadwal Aktif
                </span>
                <h2 className="mt-2 font-heading text-3xl font-semibold uppercase tracking-tight text-primary md:text-4xl">
                  Jadwal Kelas Tersedia
                </h2>
              </div>
              <p className="max-w-md text-sm text-muted-foreground">
                Informasi jam belajar, pengajar, dan ketersediaan kuota kelas yang sedang dibuka.
              </p>
            </div>

            {classesError && (
              <div className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
                {classesError}
              </div>
            )}

            <div className="mt-8 overflow-x-auto rounded-3xl border bg-card shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Program & Kelompok</th>
                    <th className="px-4 py-3">Periode</th>
                    <th className="px-4 py-3">Jam</th>
                    <th className="px-4 py-3">Laoshi</th>
                    <th className="px-4 py-3">Kuota</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {loadingClasses ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">
                        Memuat jadwal kelas...
                      </td>
                    </tr>
                  ) : publicClasses.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">
                        Belum ada jadwal kelas aktif untuk ditampilkan.
                      </td>
                    </tr>
                  ) : (
                    publicClasses.map((cls) => (
                      <tr key={cls.classId} className="hover:bg-muted/20">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-primary">
                            {cls.program.programName}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {cls.groupName} · {cls.program.levelCode}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{cls.period.month}</td>
                        <td className="px-4 py-3 tabular-nums text-foreground">
                          {cls.startTime} – {cls.endTime}
                        </td>
                        <td className="px-4 py-3 text-foreground">{cls.teacher.name}</td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              "inline-block rounded-full px-3 py-0.5 text-xs font-bold",
                              cls.isFull
                                ? "bg-rose-100 text-rose-800"
                                : "bg-emerald-100 text-emerald-800",
                            )}
                          >
                            {cls.isFull ? "Penuh" : `Sisa ${cls.remainingQuota}`}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Peluang Belajar Bahasa Mandarin */}
        {(opportunity.badge || opportunity.title || opportunity.description || opportunity.ctaLabel) && (
          <section className="border-t bg-brand-peach/25">
            <div className="mx-auto grid max-w-6xl items-center gap-8 px-6 py-14 md:grid-cols-12 md:py-16">
              <div className="flex flex-col gap-3 md:col-span-8">
                {opportunity.badge && (
                  <div className="inline-flex w-fit items-center gap-2 rounded-full bg-primary/10 px-3.5 py-1 text-xs font-bold text-primary">
                    <Globe2 className="size-3.5" aria-hidden="true" />
                    {opportunity.badge}
                  </div>
                )}
                {opportunity.title && (
                  <h2 className="font-heading text-2xl font-semibold uppercase tracking-tight text-primary md:text-3xl">
                    {opportunity.title}
                  </h2>
                )}
                {opportunity.description && (
                  <p className="max-w-prose text-sm leading-relaxed text-primary/85 md:text-base">
                    {opportunity.description}
                  </p>
                )}
              </div>
              <div className="flex md:col-span-4 md:justify-end">
                {waLink && opportunity.ctaLabel && (
                  <Button asChild size="lg" className="rounded-full px-7 font-bold">
                    <a href={waLink} {...WA_TARGET}>
                      {opportunity.ctaLabel} <ArrowRight className="ml-1 size-4" />
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Profil Tutor / Laoshi */}
        {tutors.length > 0 && (
          <section id="tutor" className="scroll-mt-20 bg-primary text-primary-foreground">
            <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
              <div className="max-w-2xl">
                <span className="text-xs font-bold uppercase tracking-widest text-brand-peach">
                  Tim Pengajar
                </span>
                <h2 className="mt-2 font-heading text-3xl font-semibold uppercase tracking-tight md:text-4xl">
                  Laoshi Profesional & Berpengalaman
                </h2>
                <p className="mt-2 text-sm text-brand-beige md:text-base" />
              </div>

              <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {tutors.map((t, idx) => {
                  const tutorPhoto = safeImageUrl(t.photoUrl);
                  return (
                    <article
                      key={t.id || `tut-${idx}`}
                      className="flex flex-col gap-4 rounded-3xl border border-primary-foreground/15 bg-primary-foreground/5 p-6"
                    >
                      {tutorPhoto && (
                        <img
                          src={tutorPhoto}
                          alt={t.name}
                          className="h-44 w-full rounded-2xl object-cover"
                        />
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-heading text-xl font-semibold">{t.name}</h3>
                        <span className="rounded-full bg-brand-beige px-3 py-1 text-xs font-bold text-primary">
                          {t.mode === "online" ? "Kelas Online" : "Kelas Offline"}
                        </span>
                      </div>
                      {t.credentials.length > 0 && (
                        <ul className="flex flex-col gap-2.5 text-sm text-primary-foreground/90">
                          {t.credentials.map((c, i) => (
                            <li key={`${c}-${i}`} className="flex items-start gap-2.5">
                              <Star
                                className="mt-1 size-3.5 shrink-0 fill-brand-peach text-brand-peach"
                                aria-hidden="true"
                              />
                              <span>{c}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Testimoni Siswa */}
        {testimonials.length > 0 && (
          <section id="testimoni" className="scroll-mt-20 border-t">
            <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
              <div className="mx-auto max-w-2xl text-center">
                <span className="text-xs font-bold uppercase tracking-widest text-primary/70">
                  Cerita Siswa
                </span>
                <h2 className="mt-2 font-heading text-3xl font-semibold uppercase tracking-tight text-primary md:text-4xl">
                  Apa Kata Mereka?
                </h2>
              </div>

              <div className="mt-10 grid gap-6 md:grid-cols-3">
                {testimonials.map((item) => {
                  const avatar = safeImageUrl(
                    (item as { avatarUrl?: string }).avatarUrl,
                  );
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col justify-between gap-5 rounded-3xl border bg-card p-6 shadow-sm"
                    >
                      <div className="flex flex-col gap-3">
                        <Quote className="size-7 text-brand-peach" aria-hidden="true" />
                        <p className="text-sm leading-relaxed text-primary/85">
                          {item.quote}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 border-t pt-4">
                        {avatar && (
                          <img
                            src={avatar}
                            alt={item.name}
                            className="size-11 shrink-0 rounded-full object-cover"
                          />
                        )}
                        <div>
                          <p className="font-heading text-base font-semibold text-primary">
                            {item.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {item.roleOrProgram ?? ""}
                          </p>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 border-t bg-brand-beige/25">
          <div className="mx-auto max-w-4xl px-6 py-16 md:py-20">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-widest text-primary/70">
                Pertanyaan Umum
              </span>
              <h2 className="mt-2 font-heading text-3xl font-semibold uppercase tracking-tight text-primary md:text-4xl">
                FAQ Haoxing
              </h2>
              <p className="mt-3 text-sm text-muted-foreground md:text-base">
                Jawaban singkat seputar pendaftaran, sistem kelas, dan program belajar.
              </p>
            </div>

            <div className="mt-10 flex flex-col gap-3">
              {LANDING_FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={item.question}
                    className="overflow-hidden rounded-2xl border bg-card shadow-sm"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-primary transition-colors hover:bg-muted/40"
                    >
                      <span className="text-sm md:text-base">{item.question}</span>
                      <ChevronDown
                        className={cn(
                          "size-4 shrink-0 text-muted-foreground transition-transform",
                          isOpen && "rotate-180",
                        )}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t px-5 py-4 text-sm leading-relaxed text-muted-foreground">
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Form Kirim Pertanyaan FAQ Publik */}
            <form
              onSubmit={(e) => void handleFaqSubmit(e)}
              className="mt-8 space-y-3 rounded-3xl border bg-card p-6 shadow-sm"
            >
              <p className="font-heading text-base font-semibold text-primary">
                Ajukan Pertanyaan Baru
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={faqName}
                  onChange={(e) => setFaqName(e.target.value)}
                  placeholder="Nama (opsional)"
                  className="rounded-xl border bg-background px-3.5 py-2 text-sm text-foreground"
                />
                <input
                  type="email"
                  value={faqEmail}
                  onChange={(e) => setFaqEmail(e.target.value)}
                  placeholder="Email (opsional)"
                  className="rounded-xl border bg-background px-3.5 py-2 text-sm text-foreground"
                />
              </div>
              <textarea
                required
                rows={2}
                value={faqQuestion}
                onChange={(e) => setFaqQuestion(e.target.value)}
                placeholder="Tulis pertanyaan Anda terkait kelas atau pendaftaran..."
                className="w-full rounded-xl border bg-background px-3.5 py-2 text-sm text-foreground"
              />
              {faqError && (
                <p className="text-xs font-medium text-destructive">{faqError}</p>
              )}
              {faqSuccess && (
                <p className="text-xs font-medium text-emerald-700">{faqSuccess}</p>
              )}
              <Button
                type="submit"
                disabled={submittingFaq}
                className="rounded-full px-6 font-bold"
              >
                {submittingFaq ? "Mengirim..." : "Kirim Pertanyaan"}
              </Button>
            </form>
          </div>
        </section>

        {/* Kontak */}
        <section id="kontak" className="scroll-mt-20 border-t">
          <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
            <div className="grid gap-8 rounded-3xl bg-brand-beige p-8 text-primary md:grid-cols-2 md:p-12">
              <div className="flex flex-col gap-4">
                <span className="text-xs font-bold uppercase tracking-widest text-primary/70">
                  Konsultasi Gratis
                </span>
                <h2 className="font-heading text-3xl font-semibold uppercase tracking-tight md:text-4xl">
                  Hubungi Haoxing
                </h2>
                <p className="max-w-prose text-sm leading-relaxed md:text-base" />
                {waLink && (
                  <Button asChild size="lg" className="mt-2 w-fit rounded-full px-7 font-bold">
                    <a href={waLink} {...WA_TARGET}>
                      Chat Admin via WhatsApp <ArrowRight className="ml-1 size-4" />
                    </a>
                  </Button>
                )}
              </div>

              <ul className="flex flex-col justify-center gap-4 rounded-2xl bg-background/70 p-6 text-sm md:text-base">
                {contact.address && (
                  <li className="flex items-start gap-3">
                    <MapPin className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                    <span>{contact.address}</span>
                  </li>
                )}
                {contact.whatsapp && (
                  <li className="flex items-center gap-3">
                    <Phone className="size-5 shrink-0 text-primary" aria-hidden="true" />
                    <span>{contact.whatsapp}</span>
                  </li>
                )}
                {contact.instagram && (
                  <li className="flex items-center gap-3">
                    <AtSign className="size-5 shrink-0 text-primary" aria-hidden="true" />
                    {igLink ? (
                      <a href={igLink} {...WA_TARGET} className="underline-offset-4 hover:underline">
                        {contact.instagram.replace(/^@/, "")}
                      </a>
                    ) : (
                      contact.instagram.replace(/^@/, "")
                    )}
                  </li>
                )}
              </ul>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t bg-background">
        <div
          className={cn(
            "mx-auto flex max-w-6xl items-center justify-center px-6 py-8 text-center text-sm text-muted-foreground",
          )}
        >
          <p>&copy; {new Date().getFullYear()} Haoxing Mandarin Center. Hak cipta dilindungi.</p>
        </div>
      </footer>

      {/* Floating WhatsApp CTA */}
      {waLink && (
        <a
          href={waLink}
          {...WA_TARGET}
          aria-label="Chat Admin via WhatsApp"
          className="fixed bottom-6 right-6 z-50 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3.5 text-sm font-bold text-primary-foreground shadow-lg transition-transform hover:scale-105"
        >
          <MessageCircle className="size-5 text-brand-peach" aria-hidden="true" />
          <span className="hidden sm:inline">Chat Admin</span>
        </a>
      )}
    </div>
  );
}