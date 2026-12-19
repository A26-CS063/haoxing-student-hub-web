import { useRef, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Expand,
  Image as ImageIcon,
  Quote,
  Star,
  X,
} from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Timeline } from '@/components/ui/timeline';
import { useCms } from '@/context/CmsContext';
import { safeImageUrl } from '@/lib/cms/links';
import {
  STATIC_ACTIVITIES,
  STATIC_ALUMNI_STORIES,
  STATIC_BROCHURES,
  STATIC_TESTIMONIALS,
  STATIC_TUTORS,
  type StaticActivityItem,
  type StaticAlumniStory,
  type StaticBrochureItem,
  type StaticTestimonialItem,
  type StaticTutorItem,
} from '@/lib/cms/staticShowcaseData';
import { cn } from '@/lib/utils';

interface ShowcaseBandProps {
  id?: string;
  children: ReactNode;
}

function ShowcaseBand({ id, children }: ShowcaseBandProps) {
  return (
    <section id={id} className="border-b">
      <div className="mx-auto max-w-6xl border-x">{children}</div>
    </section>
  );
}

interface ShowcaseHeadingProps {
  tag: string;
  title: string;
  description?: string;
}

function ShowcaseHeading({ tag, title, description }: ShowcaseHeadingProps) {
  return (
    <div className="flex flex-col gap-3">
      <span className="text-muted-foreground inline-flex items-center gap-2 font-mono text-xs">
        <span className="bg-primary size-1.5 rounded-[2px]" aria-hidden="true" />
        {tag}
      </span>
      <h2 className="font-heading text-foreground text-3xl font-medium tracking-tighter text-balance md:text-5xl">
        {title}
      </h2>
      {description && <p className="text-muted-foreground max-w-xl text-base leading-relaxed">{description}</p>}
    </div>
  );
}

interface LightboxSlide {
  src: string;
  title: string;
  subtitle?: string;
  downloadName?: string;
}

interface ShowcaseLightboxProps {
  slides: LightboxSlide[];
  activeIndex: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onIndexChange: (index: number) => void;
  whatsappLink?: string | null;
}

function ShowcaseLightbox({
  slides,
  activeIndex,
  open,
  onOpenChange,
  onIndexChange,
  whatsappLink,
}: ShowcaseLightboxProps) {
  const current = slides[activeIndex];
  const hasMultiple = slides.length > 1;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/90 backdrop-blur-md" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 flex flex-col justify-between p-4 outline-none md:p-8"
        >
          <DialogPrimitive.Title className="sr-only">{current?.title ?? 'Pratinjau Gambar'}</DialogPrimitive.Title>

          {current && (
            <>
              <div className="mx-auto flex w-full max-w-5xl items-start justify-between gap-4">
                <div className="space-y-0.5 text-white">
                  <p className="font-heading text-base font-medium md:text-lg">{current.title}</p>
                  {current.subtitle && <p className="text-xs text-white/70">{current.subtitle}</p>}
                </div>

                <DialogPrimitive.Close asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-9 shrink-0 rounded-none border border-white/15 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                    aria-label="Tutup pratinjau"
                  >
                    <X className="size-4" />
                  </Button>
                </DialogPrimitive.Close>
              </div>

              <div className="relative mx-auto flex min-h-0 w-full max-w-5xl flex-1 items-center justify-center py-4">
                {hasMultiple && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onIndexChange(activeIndex === 0 ? slides.length - 1 : activeIndex - 1)}
                    className="absolute left-0 z-10 size-10 rounded-none border border-white/15 bg-black/60 text-white backdrop-blur-sm hover:bg-white/20 hover:text-white md:left-2"
                    aria-label="Gambar sebelumnya"
                  >
                    <ChevronLeft className="size-5" />
                  </Button>
                )}

                <img
                  src={current.src}
                  alt={current.title}
                  className="max-h-[75vh] max-w-full border border-white/10 object-contain shadow-2xl"
                />

                {hasMultiple && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onIndexChange((activeIndex + 1) % slides.length)}
                    className="absolute right-0 z-10 size-10 rounded-none border border-white/15 bg-black/60 text-white backdrop-blur-sm hover:bg-white/20 hover:text-white md:right-2"
                    aria-label="Gambar berikutnya"
                  >
                    <ChevronRight className="size-5" />
                  </Button>
                )}
              </div>

              <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-xs text-white/60 tabular-nums">
                  {hasMultiple ? `${activeIndex + 1} / ${slides.length}` : 'Pratinjau Penuh'}
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  {current.downloadName && (
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="rounded-none border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                    >
                      <a href={current.src} download={current.downloadName}>
                        <Download className="size-4" />
                        Unduh
                      </a>
                    </Button>
                  )}
                  {whatsappLink && (
                    <Button asChild size="sm" className="rounded-none">
                      <a href={whatsappLink} target="_blank" rel="noopener noreferrer">
                        Tanya Admin via WhatsApp
                        <ArrowRight className="size-4" />
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function LandingBrochuresSection({ whatsappLink }: { whatsappLink: string | null }) {
  const { content } = useCms();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const brochures: StaticBrochureItem[] =
    content.brochures && content.brochures.length > 0
      ? content.brochures
          .filter((item) => Boolean(safeImageUrl(item.imageUrl)))
          .map((item, idx) => ({
            id: item.id || `brosur-${idx + 1}`,
            title: item.title || `Brosur #${idx + 1}`,
            subtitle: item.subtitle ?? '',
            image: safeImageUrl(item.imageUrl) ?? '',
            filename: item.filename || `brosur-${idx + 1}.webp`,
          }))
      : STATIC_BROCHURES;

  const activeBrochures = brochures.length > 0 ? brochures : STATIC_BROCHURES;
  const bannerBrochure = activeBrochures.find((item) => item.id === 'banner-terbaru');
  const portraitBrochure = activeBrochures.find((item) => item.id === 'brosur-3');
  const landscapeBrochures = activeBrochures.filter((item) => item.id === 'brosur-1' || item.id === 'brosur-2');
  const usesCustomLayout = Boolean(bannerBrochure || portraitBrochure || landscapeBrochures.length > 0);

  const slides: LightboxSlide[] = activeBrochures.map((brochure) => ({
    src: brochure.image,
    title: brochure.title,
    subtitle: brochure.subtitle,
    downloadName: brochure.filename,
  }));

  const openBrochureAt = (id: string) => {
    const idx = activeBrochures.findIndex((item) => item.id === id);
    setLightboxIndex(idx >= 0 ? idx : 0);
  };

  const renderBrochureCard = (
    brochure: (typeof STATIC_BROCHURES)[number],
    extraClassName?: string,
    imageContainerClassName?: string,
  ) => (
    <Card
      key={brochure.id}
      className={cn(
        'group flex flex-col gap-0 rounded-none border-0 border-r border-b py-0 shadow-none',
        extraClassName,
      )}
    >
      <button
        type="button"
        onClick={() => openBrochureAt(brochure.id)}
        className={cn(
          'bg-muted/20 relative flex w-full items-center justify-center overflow-hidden border-b p-3 text-left',
          imageContainerClassName,
        )}
      >
        <img
          src={brochure.image}
          alt={brochure.title}
          loading="lazy"
          decoding="async"
          className="h-auto max-h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.01]"
        />
        <span className="bg-background/90 text-foreground absolute right-3 bottom-3 inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[11px] backdrop-blur-sm">
          <Expand className="size-3" />
          Perbesar
        </span>
      </button>

      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="font-heading text-base font-medium">{brochure.title}</p>
          <p className="text-muted-foreground text-xs leading-relaxed">{brochure.subtitle}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 rounded-none px-3 text-xs"
            onClick={() => openBrochureAt(brochure.id)}
          >
            Perbesar
          </Button>
          <Button asChild variant="ghost" size="icon" className="size-8 shrink-0 rounded-none border">
            <a href={brochure.image} download={brochure.filename} aria-label={`Unduh ${brochure.title}`}>
              <Download className="size-3.5" />
            </a>
          </Button>
        </div>
      </div>
    </Card>
  );

  return (
    <ShowcaseBand id="brosur">
      <div className="px-6 py-16 md:px-10 md:py-20">
        <ShowcaseHeading
          tag="Brosur & Informasi"
          title="Panduan lengkap program belajar"
          description="Seluruh brosur tampil utuh tanpa terpotong. Klik gambar jika ingin memperbesar atau mengunduh."
        />
      </div>

      <div className="overflow-hidden border-t">
        {usesCustomLayout ? (
          <div className="-mr-px -mb-px grid grid-cols-1 lg:grid-cols-12">
            {bannerBrochure && renderBrochureCard(bannerBrochure, 'lg:col-span-12')}

            {portraitBrochure && renderBrochureCard(portraitBrochure, 'lg:col-span-5', 'flex-1')}

            {landscapeBrochures.length > 0 && (
              <div className="grid grid-cols-1 lg:col-span-7">
                {landscapeBrochures.map((brochure) => renderBrochureCard(brochure))}
              </div>
            )}
          </div>
        ) : (
          <div className="-mr-px -mb-px grid grid-cols-1 md:grid-cols-2">
            {activeBrochures.map((brochure) => renderBrochureCard(brochure))}
          </div>
        )}
      </div>

      <ShowcaseLightbox
        slides={slides}
        activeIndex={lightboxIndex ?? 0}
        open={lightboxIndex !== null}
        onOpenChange={(open) => !open && setLightboxIndex(null)}
        onIndexChange={setLightboxIndex}
        whatsappLink={whatsappLink}
      />
    </ShowcaseBand>
  );
}

export function LandingTutorsSection() {
  const { content } = useCms();

  const tutors: StaticTutorItem[] =
    content.tutors && content.tutors.length > 0
      ? content.tutors.map((tutor, idx) => ({
          id: tutor.id || `tutor-${idx + 1}`,
          name: tutor.name,
          role: tutor.role || tutor.credentials?.[0] || 'Pengajar Mandarin',
          mode: tutor.mode === 'offline' ? 'offline' : 'online',
          photo: safeImageUrl(tutor.photoUrl) ?? STATIC_TUTORS[idx % STATIC_TUTORS.length]?.photo ?? '',
          credentials: tutor.credentials ?? [],
        }))
      : STATIC_TUTORS;

  return (
    <ShowcaseBand id="tutor">
      <div className="px-6 py-16 md:px-10 md:py-20">
        <ShowcaseHeading
          tag="Tim pengajar"
          title="Laoshi profesional & berpengalaman"
          description="Belajar langsung bersama pengajar Haoxing yang sabar, terstruktur, dan fokus pada praktik nyata."
        />
      </div>

      <div className="overflow-hidden border-t">
        <div className="-mr-px -mb-px grid sm:grid-cols-2 lg:grid-cols-3">
          {tutors.map((tutor) => (
            <Card key={tutor.id} className="group gap-0 rounded-none border-0 border-r border-b py-0 shadow-none">
              <div className="bg-muted/30 relative aspect-[4/5] w-full overflow-hidden border-b">
                <img
                  src={tutor.photo}
                  alt={tutor.name}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-top transition-all duration-300 group-hover:scale-[1.02] group-hover:grayscale"
                />
                <Badge
                  variant="outline"
                  className="bg-background/90 text-foreground absolute top-3 right-3 rounded-none font-mono text-[11px] font-normal backdrop-blur-sm"
                >
                  {tutor.mode === 'online' ? 'Kelas online' : 'Kelas offline'}
                </Badge>
              </div>

              <CardHeader className="gap-1.5 p-6 pb-3">
                <CardTitle className="font-heading text-xl font-medium tracking-tight">{tutor.name}</CardTitle>
                <CardDescription className="text-xs">{tutor.role}</CardDescription>
              </CardHeader>

              <CardContent className="px-6 pb-6">
                <ul className="text-muted-foreground flex flex-col gap-2 text-sm">
                  {tutor.credentials.map((credential) => (
                    <li key={credential} className="flex items-start gap-2.5">
                      <Star className="fill-primary text-primary mt-1 size-3.5 shrink-0" aria-hidden="true" />
                      <span>{credential}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </ShowcaseBand>
  );
}

export function LandingActivitiesSection() {
  const { content } = useCms();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const activities: StaticActivityItem[] =
    content.activities && content.activities.length > 0
      ? content.activities
          .filter((item) => Boolean(safeImageUrl(item.imageUrl)))
          .map((item, idx) => ({
            id: item.id || `kegiatan-${idx + 1}`,
            title: item.title,
            caption: item.caption ?? '',
            image: safeImageUrl(item.imageUrl) ?? '',
          }))
      : STATIC_ACTIVITIES;

  const activeActivities = activities.length > 0 ? activities : STATIC_ACTIVITIES;

  const slides: LightboxSlide[] = activeActivities.map((activity) => ({
    src: activity.image,
    title: activity.title,
    subtitle: activity.caption,
  }));

  return (
    <ShowcaseBand id="kegiatan">
      <div className="px-6 py-16 md:px-10 md:py-20">
        <ShowcaseHeading
          tag="Kegiatan Haoxing"
          title="Suasana belajar & kebersamaan kelas"
          description="Dokumentasi sesi kelas, praktik percakapan, dan aktivitas siswa di Haoxing Mandarin Center."
        />
      </div>

      <div className="overflow-hidden border-t">
        <div className="-mr-px -mb-px grid grid-cols-2 lg:grid-cols-4">
          {activeActivities.map((activity, index) => (
            <button
              key={activity.id}
              type="button"
              onClick={() => setLightboxIndex(index)}
              className="group bg-muted/20 relative flex flex-col justify-between overflow-hidden border-r border-b text-left"
            >
              <div className="flex aspect-square w-full items-center justify-center overflow-hidden p-2">
                <img
                  src={activity.image}
                  alt={activity.title}
                  loading="lazy"
                  decoding="async"
                  className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="bg-background/95 border-t px-4 py-3">
                <p className="text-foreground text-sm font-medium">{activity.title}</p>
                <p className="text-muted-foreground line-clamp-1 text-xs">{activity.caption}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      <ShowcaseLightbox
        slides={slides}
        activeIndex={lightboxIndex ?? 0}
        open={lightboxIndex !== null}
        onOpenChange={(open) => !open && setLightboxIndex(null)}
        onIndexChange={setLightboxIndex}
      />
    </ShowcaseBand>
  );
}

export function LandingAlumniStoriesSection() {
  const { content } = useCms();
  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const alumniStories: StaticAlumniStory[] =
    content.alumniStories && content.alumniStories.length > 0
      ? content.alumniStories
          .filter((item) => Boolean(safeImageUrl(item.coverImageUrl)))
          .map((item, idx) => ({
            id: item.id || `alumni-${idx + 1}`,
            name: item.name,
            achievement: item.achievement,
            quote: item.quote,
            coverImage: safeImageUrl(item.coverImageUrl) ?? '',
            slides: (item.slides ?? []).map((slide) => safeImageUrl(slide)).filter((slide): slide is string => Boolean(slide)),
          }))
      : STATIC_ALUMNI_STORIES;

  const activeStories = alumniStories.length > 0 ? alumniStories : STATIC_ALUMNI_STORIES;
  const selectedStory = activeStories.find((story) => story.id === selectedStoryId) ?? null;

  const timelineData = selectedStory
    ? selectedStory.slides.map((slideSrc, slideIndex) => ({
        title: `Bagian ${String(slideIndex + 1).padStart(2, '0')}`,
        subtitle: `Slide ${slideIndex + 1} dari ${selectedStory.slides.length}`,
        content: (
          <div className="border border-white/10 bg-zinc-950/80 p-3 shadow-2xl md:p-4">
            <img
              src={slideSrc}
              alt={`Cerita Alumni ${selectedStory.name} bagian ${slideIndex + 1}`}
              loading="lazy"
              decoding="async"
              className="max-h-[70vh] w-full object-contain"
            />
          </div>
        ),
      }))
    : [];

  return (
    <ShowcaseBand id="alumni">
      <div className="px-6 py-16 md:px-10 md:py-20">
        <ShowcaseHeading
          tag="Cerita Alumni"
          title="Perjalanan belajar alumni Haoxing"
          description="Simak kisah Diyah dan Utari dari awal belajar hingga meraih target bahasa Mandarin mereka."
        />
      </div>

      <div className="overflow-hidden border-t">
        <div className="-mr-px -mb-px grid md:grid-cols-2">
          {activeStories.map((story) => (
            <Card key={story.id} className="group gap-0 rounded-none border-0 border-r border-b py-0 shadow-none">
              <button
                type="button"
                onClick={() => setSelectedStoryId(story.id)}
                className="bg-muted/20 relative aspect-[4/5] w-full overflow-hidden border-b text-left"
              >
                <img
                  src={story.coverImage}
                  alt={`Cerita Alumni ${story.name}`}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <Badge
                  variant="outline"
                  className="bg-background/90 text-foreground absolute top-3 right-3 rounded-none font-mono text-[11px] font-normal backdrop-blur-sm"
                >
                  {story.slides.length} Bagian Cerita
                </Badge>
              </button>

              <CardHeader className="gap-1.5 p-6 pb-3">
                <span className="text-muted-foreground font-mono text-xs">{story.achievement}</span>
                <CardTitle className="font-heading text-2xl font-medium tracking-tight">
                  Cerita Alumni: {story.name}
                </CardTitle>
              </CardHeader>

              <CardContent className="px-6 pb-5">
                <p className="text-muted-foreground text-sm leading-relaxed">“{story.quote}”</p>
              </CardContent>

              <CardFooter className="mt-auto border-t p-6">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedStoryId(story.id)}
                  className="w-full justify-between rounded-none font-normal"
                >
                  <span>Lihat cerita</span>
                  <ArrowRight className="size-4" />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>

      <DialogPrimitive.Root open={selectedStory !== null} onOpenChange={(open) => !open && setSelectedStoryId(null)}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/90 backdrop-blur-md" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 flex flex-col outline-none"
          >
            <DialogPrimitive.Title className="sr-only">
              {selectedStory ? `Cerita Alumni — ${selectedStory.name}` : 'Timeline Cerita Alumni'}
            </DialogPrimitive.Title>

            {selectedStory && (
              <>
                <div className="border-b border-white/10 bg-black/60 backdrop-blur-md">
                  <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-4 md:px-10">
                    <div className="space-y-0.5 text-white">
                      <p className="font-heading text-base font-medium md:text-lg">
                        Cerita Alumni — {selectedStory.name}
                      </p>
                      <p className="text-xs text-white/70">
                        {selectedStory.achievement} · {selectedStory.slides.length} bagian perjalanan
                      </p>
                    </div>

                    <DialogPrimitive.Close asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-9 shrink-0 rounded-none border border-white/15 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                        aria-label="Tutup timeline cerita"
                      >
                        <X className="size-4" />
                      </Button>
                    </DialogPrimitive.Close>
                  </div>
                </div>

                <div ref={scrollContainerRef} className="min-h-0 flex-1 overflow-y-auto">
                  <div className="mx-auto max-w-5xl">
                    <div className="border-b border-white/10 px-6 py-8 md:px-10">
                      <p className="max-w-2xl text-sm leading-relaxed text-white/80 md:text-base">
                        “{selectedStory.quote}”
                      </p>
                    </div>
                    <Timeline data={timelineData} scrollContainerRef={scrollContainerRef} tone="dark" />
                  </div>
                </div>
              </>
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </ShowcaseBand>
  );
}

export function LandingTestimonialsMarqueeSection() {
  const { content } = useCms();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const testimonials: StaticTestimonialItem[] =
    content.testimonials && content.testimonials.length > 0
      ? content.testimonials.map((item, idx) => ({
          id: item.id || `testimoni-${idx + 1}`,
          name: item.name,
          program: item.roleOrProgram || 'Siswa Haoxing',
          quote: item.quote,
          image: safeImageUrl(item.imageUrl) ?? STATIC_TESTIMONIALS[idx % STATIC_TESTIMONIALS.length]?.image ?? '',
        }))
      : STATIC_TESTIMONIALS;

  const activeTestimonials = testimonials.length > 0 ? testimonials : STATIC_TESTIMONIALS;

  const slides: LightboxSlide[] = activeTestimonials.map((item) => ({
    src: item.image,
    title: `Testimoni — ${item.name}`,
    subtitle: item.program,
  }));

  const marqueeItems = [...activeTestimonials, ...activeTestimonials];

  return (
    <ShowcaseBand id="testimoni">
      <div className="px-6 py-16 md:px-10 md:py-20">
        <ShowcaseHeading
          tag="Testimoni"
          title="Apa kata siswa kami"
          description="Pengalaman nyata siswa yang belajar bersama Haoxing. Arahkan kursor untuk menjeda, atau klik untuk melihat gambar testimoni asli."
        />
      </div>

      <div className="marquee-group relative overflow-hidden border-t py-6">
        <div className="animate-marquee gap-4 px-4">
          {marqueeItems.map((testimonial, index) => {
            const originalIndex = index % activeTestimonials.length;
            return (
              <Card
                key={`${testimonial.id}-${index}`}
                className={cn(
                  'bg-card flex w-80 shrink-0 flex-col justify-between gap-4 rounded-none border p-5 shadow-none',
                )}
              >
                <CardContent className="space-y-3 p-0">
                  <Quote className="text-primary size-5" aria-hidden="true" />
                  <p className="text-foreground/90 text-sm leading-relaxed">{testimonial.quote}</p>
                </CardContent>

                <CardFooter className="flex items-center justify-between gap-2 border-t p-0 pt-3">
                  <div>
                    <p className="text-sm font-medium">{testimonial.name}</p>
                    <p className="text-muted-foreground text-xs">{testimonial.program}</p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-primary h-7 rounded-none px-2 text-xs"
                    onClick={() => setLightboxIndex(originalIndex)}
                  >
                    <ImageIcon className="size-3.5" />
                    Bukti
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </div>

      <ShowcaseLightbox
        slides={slides}
        activeIndex={lightboxIndex ?? 0}
        open={lightboxIndex !== null}
        onOpenChange={(open) => !open && setLightboxIndex(null)}
        onIndexChange={setLightboxIndex}
      />
    </ShowcaseBand>
  );
}
