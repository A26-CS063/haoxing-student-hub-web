import React, { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CheckCircle2, Eye, PencilLine, Plus, RefreshCw, RotateCcw, Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { CmsImageUploader } from '@/components/cms/CmsImageUploader';
import { SortableProgramCard } from '@/components/cms/SortableProgramCard';
import { SortableSlideUploader } from '@/components/cms/SortableSlideUploader';
import { SortableStringListInput } from '@/components/cms/SortableStringListInput';
import { SortableTutorCard } from '@/components/cms/SortableTutorCard';
import { ConfirmDeleteDialog } from '@/components/portal/ConfirmDeleteDialog';
import { PortalPageHeader } from '@/components/portal/PortalPageHeader';
import { ProgramFormDialog } from '@/components/programs/ProgramDialogs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/context/AuthContext';
import { useCms } from '@/context/CmsContext';
import { useProgramMutations, useProgramsListQuery } from '@/hooks/queries/useProgramsQueries';
import { getErrorMessage } from '@/lib/api/apiError';
import { safeImageUrl } from '@/lib/cms/links';
import { readProgramOrder, sortProgramsBySavedOrder, writeProgramOrder } from '@/lib/cms/programOrder';
import type { ProgramFormValues } from '@/schemas/program.schema';
import { DEFAULT_CMS_CONTENT, saveSiteContent } from '@/services/cms/cmsService';
import type { ProgramResponse } from '@/types/program.types';
import type {
  CmsActivityItem,
  CmsAlumniStoryItem,
  CmsBrochureItem,
  CmsFaqItem,
  CmsTestimonialItem,
  SiteContent,
} from '@/types/cms.types';

type WebsiteSectionKey =
  'hero' | 'programs' | 'brochures' | 'tutors' | 'activities' | 'alumniStories' | 'testimonials' | 'faqs' | 'contact';

const SECTION_LABELS: Record<WebsiteSectionKey, string> = {
  hero: 'Hero & Banner',
  programs: 'Program Kelas',
  brochures: 'Brosur & Banner',
  tutors: 'Laoshi',
  activities: 'Kegiatan',
  alumniStories: 'Cerita Alumni',
  testimonials: 'Testimoni',
  faqs: 'FAQ',
  contact: 'Kontak',
};

const MAX_CMS_PAYLOAD_BYTES = 500 * 1024;
const CMS_DRAFT_STORAGE_KEY = 'hsh.cms.draft';
const CMS_SECTION_STORAGE_KEY = 'hsh.cms.section';

interface StrictCmsPayload {
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    highlights: string[];
    imageUrl: string;
  };
  brochures: CmsBrochureItem[];
  tutors: Array<{
    id?: string;
    name: string;
    role: string;
    mode: 'online' | 'offline';
    photoUrl: string;
    credentials: string[];
  }>;
  activities: CmsActivityItem[];
  alumniStories: CmsAlumniStoryItem[];
  testimonials: CmsTestimonialItem[];
  faqs: CmsFaqItem[];
  contact: {
    address: string;
    whatsapp: string;
    instagram: string;
    tiktok: string;
  };
}

function toStrictCmsPayload(source: SiteContent): StrictCmsPayload {
  return {
    hero: {
      eyebrow: source.hero.eyebrow ?? '',
      title: source.hero.title ?? '',
      subtitle: source.hero.subtitle ?? '',
      ctaLabel: source.hero.ctaLabel ?? '',
      highlights: (source.hero.highlights ?? []).map((item) => item.trim()).filter(Boolean).slice(0, 5),
      imageUrl: source.hero.imageUrl ?? '',
    },
    brochures: (source.brochures ?? []).slice(0, 12).map((brochure, index) => ({
      id: brochure.id || `brosur-${index + 1}`,
      title: brochure.title ?? '',
      subtitle: brochure.subtitle ?? '',
      imageUrl: brochure.imageUrl ?? '',
      filename: brochure.filename ?? '',
    })),
    tutors: (source.tutors ?? []).slice(0, 24).map((tutor) => ({
      ...(tutor.id ? { id: tutor.id } : {}),
      name: tutor.name ?? '',
      role: tutor.role ?? '',
      mode: tutor.mode === 'offline' ? 'offline' : 'online',
      photoUrl: tutor.photoUrl ?? '',
      credentials: (tutor.credentials ?? []).map((item) => item.trim()).filter(Boolean).slice(0, 6),
    })),
    activities: (source.activities ?? []).slice(0, 24).map((activity, index) => ({
      id: activity.id || `kegiatan-${index + 1}`,
      title: activity.title ?? '',
      caption: activity.caption ?? '',
      imageUrl: activity.imageUrl ?? '',
    })),
    alumniStories: (source.alumniStories ?? []).slice(0, 12).map((story, index) => ({
      id: story.id || `alumni-${index + 1}`,
      name: story.name ?? '',
      achievement: story.achievement ?? '',
      quote: story.quote ?? '',
      coverImageUrl: story.coverImageUrl ?? '',
      slides: (story.slides ?? []).map((slide) => slide.trim()).filter(Boolean).slice(0, 12),
    })),
    testimonials: (source.testimonials ?? []).slice(0, 24).map((testimonial, index) => ({
      id: testimonial.id || `testimoni-${index + 1}`,
      name: testimonial.name ?? '',
      roleOrProgram: testimonial.roleOrProgram ?? '',
      quote: testimonial.quote ?? '',
      imageUrl: testimonial.imageUrl ?? '',
    })),
    faqs: (source.faqs ?? []).slice(0, 20).map((faq, index) => ({
      id: faq.id || `faq-${index + 1}`,
      question: faq.question ?? '',
      answer: faq.answer ?? '',
    })),
    contact: {
      address: source.contact.address ?? '',
      whatsapp: source.contact.whatsapp ?? '',
      instagram: source.contact.instagram ?? '',
      tiktok: source.contact.tiktok ?? '',
    },
  };
}

function readSavedSection(): WebsiteSectionKey {
  if (typeof window === 'undefined') return 'hero';
  try {
    const raw = window.localStorage.getItem(CMS_SECTION_STORAGE_KEY) as WebsiteSectionKey | null;
    if (raw && raw in SECTION_LABELS) return raw;
    return 'hero';
  } catch {
    return 'hero';
  }
}

function readSavedDraft(): SiteContent | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CMS_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    return cloneContent(JSON.parse(raw) as SiteContent);
  } catch {
    return null;
  }
}

function writeSavedDraft(draft: SiteContent | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!draft) {
      window.localStorage.removeItem(CMS_DRAFT_STORAGE_KEY);
    } else {
      window.localStorage.setItem(CMS_DRAFT_STORAGE_KEY, JSON.stringify(draft));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function mergePlaceholderTutors(tutors: SiteContent['tutors']): SiteContent['tutors'] {
  const defaultTutors = DEFAULT_CMS_CONTENT.tutors ?? [];
  if (!tutors || tutors.length === 0) return defaultTutors;

  const hasPlaceholders = tutors.some((tutor) => /^pengajar\s*\d*$/i.test((tutor.name ?? '').trim()));
  if (!hasPlaceholders) return tutors;

  const customOrNamed = tutors.filter((tutor) => !/^pengajar\s*\d*$/i.test((tutor.name ?? '').trim()));
  const existingNames = new Set(customOrNamed.map((tutor) => tutor.name.trim().toLowerCase()));
  const remainingDefaults = defaultTutors.filter((tutor) => !existingNames.has(tutor.name.trim().toLowerCase()));

  return [...customOrNamed, ...remainingDefaults];
}

function cloneContent(source: SiteContent): SiteContent {
  const parsed = JSON.parse(JSON.stringify(source)) as SiteContent;
  return {
    ...parsed,
    brochures: parsed.brochures?.length ? parsed.brochures : DEFAULT_CMS_CONTENT.brochures ?? [],
    tutors: mergePlaceholderTutors(parsed.tutors),
    activities: parsed.activities?.length ? parsed.activities : DEFAULT_CMS_CONTENT.activities ?? [],
    alumniStories: parsed.alumniStories?.length ? parsed.alumniStories : DEFAULT_CMS_CONTENT.alumniStories ?? [],
    testimonials: parsed.testimonials?.length ? parsed.testimonials : DEFAULT_CMS_CONTENT.testimonials ?? [],
    faqs: parsed.faqs ?? [],
  };
}

function formatProgramRupiah(value: string | number): string {
  const num = typeof value === 'number' ? value : Number(value ?? 0);
  if (!Number.isFinite(num)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
}

function createEmptyBrochure(index: number): CmsBrochureItem {
  return {
    id: `brosur-${Date.now()}-${index}`,
    title: '',
    subtitle: '',
    imageUrl: '',
    filename: '',
  };
}

function createEmptyTutor(index: number) {
  return {
    id: `tut-${Date.now()}-${index}`,
    name: '',
    role: '',
    mode: 'online' as const,
    photoUrl: '',
    credentials: [] as string[],
  };
}

function createEmptyActivity(index: number): CmsActivityItem {
  return {
    id: `kegiatan-${Date.now()}-${index}`,
    title: '',
    caption: '',
    imageUrl: '',
  };
}

function createEmptyAlumniStory(index: number): CmsAlumniStoryItem {
  return {
    id: `alumni-${Date.now()}-${index}`,
    name: '',
    achievement: '',
    quote: '',
    coverImageUrl: '',
    slides: [],
  };
}

function createEmptyTestimonial(index: number): CmsTestimonialItem {
  return {
    id: `testimoni-${Date.now()}-${index}`,
    name: '',
    roleOrProgram: '',
    quote: '',
    imageUrl: '',
  };
}

function createEmptyFaq(index: number): CmsFaqItem {
  return {
    id: `faq-${Date.now()}-${index}`,
    question: '',
    answer: '',
  };
}

const INPUT_CLASS = 'bg-background w-full rounded-none border px-3 py-2 text-sm';
const ITEM_BOX_CLASS = 'space-y-3 rounded-none border p-4';
const PREVIEW_BOX_CLASS = 'bg-muted/20 space-y-2 rounded-none border p-3.5 text-xs';

export const AdminCmsPage: React.FC = () => {
  const { role } = useAuth();
  const { content, loading, error, refreshContent, updateLocalContent } = useCms();

  const [selectedSection, setSelectedSection] = useState<WebsiteSectionKey>(() => readSavedSection());
  const [draft, setDraft] = useState<SiteContent>(() => readSavedDraft() ?? cloneContent(content));
  const [showPreview, setShowPreview] = useState<boolean>(true);
  const [confirmPublish, setConfirmPublish] = useState<boolean>(false);

  const [publishing, setPublishing] = useState<boolean>(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [publishSuccess, setPublishSuccess] = useState<string | null>(null);

  const programsQuery = useProgramsListQuery({});
  const { createProgram, updateProgram, deleteProgram } = useProgramMutations();
  const [programDialogOpen, setProgramDialogOpen] = useState(false);
  const [editingProgram, setEditingProgram] = useState<ProgramResponse | null>(null);
  const [deletingProgram, setDeletingProgram] = useState<ProgramResponse | null>(null);

  const [programOrder, setProgramOrder] = useState<string[]>(() => readProgramOrder());

  const livePrograms = useMemo(
    () => sortProgramsBySavedOrder(programsQuery.data ?? [], programOrder),
    [programsQuery.data, programOrder],
  );

  function handleProgramDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const currentIds = livePrograms.map((program) => program.programId);
    const oldIndex = currentIds.indexOf(String(active.id));
    const newIndex = currentIds.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;

    const nextOrder = arrayMove(currentIds, oldIndex, newIndex);
    setProgramOrder(nextOrder);
    writeProgramOrder(nextOrder);
  }

  const tutorSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleTutorDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setDraft((prev) => {
      const tutorIds = prev.tutors.map((t, index) => t.id || `tutor-idx-${index}`);
      const oldIndex = tutorIds.indexOf(String(active.id));
      const newIndex = tutorIds.indexOf(String(over.id));
      if (oldIndex < 0 || newIndex < 0) return prev;

      setPublishSuccess(null);
      return {
        ...prev,
        tutors: arrayMove(prev.tutors, oldIndex, newIndex),
      };
    });
  }

  useEffect(() => {
    const savedDraft = readSavedDraft();
    if (savedDraft) return;
    const cloned = cloneContent(content);
    setDraft(cloned);
  }, [content]);

  useEffect(() => {
    writeSavedDraft(draft);
  }, [draft]);

  const isAdmin = role === 'admin' || role === 'owner';
  const isBusy = loading || publishing;
  const strictPayload = useMemo(() => toStrictCmsPayload(draft), [draft]);

  const payloadSizeBytes = useMemo(() => {
    try {
      return new TextEncoder().encode(JSON.stringify(strictPayload)).length;
    } catch {
      return 0;
    }
  }, [strictPayload]);

  function handleSelectSection(section: WebsiteSectionKey) {
    setSelectedSection(section);
    try {
      window.localStorage.setItem(CMS_SECTION_STORAGE_KEY, section);
    } catch {
      // Ignore storage errors
    }
    setConfirmPublish(false);
    setLocalError(null);
  }

  function handleHeroFieldChange(field: 'eyebrow' | 'title' | 'subtitle' | 'ctaLabel' | 'imageUrl', value: string) {
    setPublishSuccess(null);
    setDraft((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        [field]: value,
      },
    }));
  }

  function handleHighlightsChange(highlights: string[]) {
    setPublishSuccess(null);
    setDraft((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        highlights: highlights.slice(0, 5),
      },
    }));
  }

  function handleProgramSubmit(values: ProgramFormValues) {
    const payload = {
      programName: values.programName,
      programType: values.programType,
      levelCode: values.levelCode,
      availableModes: values.availableModes,
      priceIdr: Number(values.priceIdr),
      defaultQuota: Number(values.defaultQuota),
      sessionCount: Number(values.sessionCount),
      requiresPretest: values.requiresPretest,
      requiredHskCert: values.requiredHskCert?.trim() ? values.requiredHskCert.trim() : null,
      packageComponents: values.packageComponents?.trim() ? values.packageComponents.trim() : null,
      isActive: values.isActive,
    };

    if (editingProgram) {
      return updateProgram.mutateAsync({ id: editingProgram.programId, payload }).then(() => {
        setProgramDialogOpen(false);
        setEditingProgram(null);
      });
    }
    return createProgram.mutateAsync(payload).then(() => {
      setProgramDialogOpen(false);
      setEditingProgram(null);
    });
  }

  function handleConfirmDeleteProgram() {
    if (!deletingProgram) return;
    void deleteProgram.mutateAsync(deletingProgram.programId).then(() => {
      setDeletingProgram(null);
    });
  }

  function handleBrochureChange(index: number, field: 'title' | 'subtitle' | 'imageUrl' | 'filename', value: string) {
    setPublishSuccess(null);
    setDraft((prev) => {
      const nextBrochures = [...(prev.brochures ?? [])];
      if (!nextBrochures[index]) return prev;
      nextBrochures[index] = { ...nextBrochures[index], [field]: value };
      return { ...prev, brochures: nextBrochures };
    });
  }

  function handleTutorChange(index: number, field: 'name' | 'role' | 'mode' | 'photoUrl', value: string) {
    setPublishSuccess(null);
    setDraft((prev) => {
      const nextTutors = [...prev.tutors];
      if (!nextTutors[index]) return prev;
      nextTutors[index] = {
        ...nextTutors[index],
        [field]: field === 'mode' ? (value === 'offline' ? 'offline' : 'online') : value,
      };
      return { ...prev, tutors: nextTutors };
    });
  }

  function handleTutorCredentialsListChange(index: number, credentials: string[]) {
    setPublishSuccess(null);
    setDraft((prev) => {
      const nextTutors = [...prev.tutors];
      if (!nextTutors[index]) return prev;
      nextTutors[index] = { ...nextTutors[index], credentials: credentials.slice(0, 6) };
      return { ...prev, tutors: nextTutors };
    });
  }

  function handleActivityChange(index: number, field: 'title' | 'caption' | 'imageUrl', value: string) {
    setPublishSuccess(null);
    setDraft((prev) => {
      const nextActivities = [...(prev.activities ?? [])];
      if (!nextActivities[index]) return prev;
      nextActivities[index] = { ...nextActivities[index], [field]: value };
      return { ...prev, activities: nextActivities };
    });
  }

  function handleAlumniStoryChange(
    index: number,
    field: 'name' | 'achievement' | 'quote' | 'coverImageUrl',
    value: string,
  ) {
    setPublishSuccess(null);
    setDraft((prev) => {
      const nextStories = [...(prev.alumniStories ?? [])];
      if (!nextStories[index]) return prev;
      nextStories[index] = { ...nextStories[index], [field]: value };
      return { ...prev, alumniStories: nextStories };
    });
  }

  function handleAlumniSlidesListChange(index: number, slides: string[]) {
    setPublishSuccess(null);
    setDraft((prev) => {
      const nextStories = [...(prev.alumniStories ?? [])];
      if (!nextStories[index]) return prev;
      nextStories[index] = { ...nextStories[index], slides: slides.slice(0, 12) };
      return { ...prev, alumniStories: nextStories };
    });
  }

  function handleTestimonialChange(
    index: number,
    field: 'name' | 'roleOrProgram' | 'quote' | 'imageUrl',
    value: string,
  ) {
    setPublishSuccess(null);
    setDraft((prev) => {
      const nextTestimonials = [...(prev.testimonials ?? [])];
      if (!nextTestimonials[index]) return prev;
      nextTestimonials[index] = { ...nextTestimonials[index], [field]: value };
      return { ...prev, testimonials: nextTestimonials };
    });
  }

  function handleFaqChange(index: number, field: 'question' | 'answer', value: string) {
    setPublishSuccess(null);
    setDraft((prev) => {
      const nextFaqs = [...(prev.faqs ?? [])];
      if (!nextFaqs[index]) return prev;
      nextFaqs[index] = { ...nextFaqs[index], [field]: value };
      return { ...prev, faqs: nextFaqs };
    });
  }

  function handleContactFieldChange(field: 'address' | 'whatsapp' | 'instagram' | 'tiktok', value: string) {
    setPublishSuccess(null);
    setDraft((prev) => ({
      ...prev,
      contact: {
        ...prev.contact,
        [field]: value,
      },
    }));
  }

  function handleDiscardDraft() {
    writeSavedDraft(null);
    const cloned = cloneContent(content);
    setDraft(cloned);
    setConfirmPublish(false);
    setLocalError(null);
    setPublishSuccess(null);
  }

  async function handlePublishToDatabase(event: FormEvent) {
    event.preventDefault();
    if (!isAdmin || isBusy) return;

    setLocalError(null);
    setPublishSuccess(null);

    if (!strictPayload.hero.title.trim()) {
      setLocalError('Judul Hero wajib diisi sebelum dipublikasikan.');
      return;
    }

    if (payloadSizeBytes > MAX_CMS_PAYLOAD_BYTES) {
      setLocalError('Ukuran payload melebihi batas maksimal 500 KB.');
      return;
    }

    setPublishing(true);
    try {
      const saved = await saveSiteContent(draft);
      writeSavedDraft(null);
      updateLocalContent(saved);
      setDraft(cloneContent(saved));
      setConfirmPublish(false);
      setPublishSuccess('Perubahan berhasil disimpan ke Database dan Landing Page sudah diperbarui.');
      toast.success('Konten website berhasil dipublikasikan.');
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'Gagal menyimpan perubahan ke database.');
      setLocalError(msg);
      toast.error(msg);
    } finally {
      setPublishing(false);
    }
  }

  const previewHeroImage = safeImageUrl(draft.hero.imageUrl);
  const brochures = draft.brochures ?? [];
  const activities = draft.activities ?? [];
  const alumniStories = draft.alumniStories ?? [];
  const testimonials = draft.testimonials ?? [];
  const faqs = draft.faqs ?? [];

  const sectionTabs: { key: WebsiteSectionKey; label: string }[] = [
    { key: 'hero', label: 'Hero & Banner' },
    { key: 'programs', label: `Program Kelas (${livePrograms.length})` },
    { key: 'brochures', label: `Brosur (${brochures.length})` },
    { key: 'tutors', label: `Laoshi (${draft.tutors.length})` },
    { key: 'activities', label: `Kegiatan (${activities.length})` },
    { key: 'alumniStories', label: `Cerita Alumni (${alumniStories.length})` },
    { key: 'testimonials', label: `Testimoni (${testimonials.length})` },
    { key: 'faqs', label: `FAQ (${faqs.length})` },
    { key: 'contact', label: 'Kontak' },
  ];

  return (
    <div className="w-full space-y-6">
      <PortalPageHeader
        tag="Operasional"
        title="Kelola Website"
        badge="Auto-Save Draf Lokal"
        description="Ubah seluruh konten Landing Page, unggah gambar baru, pratinjau hasil, lalu publikasikan ke database."
        stats={[
          { label: 'Program Kelas', value: livePrograms.length },
          { label: 'Laoshi', value: draft.tutors.length },
          { label: 'Brosur & Kegiatan', value: brochures.length + activities.length },
          {
            label: 'Ukuran Payload',
            value: `${(payloadSizeBytes / 1024).toFixed(1)} KB`,
            tone: payloadSizeBytes > 450_000 ? 'warning' : 'default',
          },
        ]}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 rounded-none px-3.5"
              onClick={() => void refreshContent()}
              disabled={isBusy}
            >
              <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} />
              Muat Ulang
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 rounded-none px-3.5"
              onClick={handleDiscardDraft}
              disabled={isBusy}
            >
              <RotateCcw className="size-4" />
              Reset Draf
            </Button>
          </>
        }
      />

      {!isAdmin && (
        <Alert className="rounded-none">
          <AlertTitle>Mode Pantau</AlertTitle>
          <AlertDescription>
            Perubahan konten ke database hanya diizinkan untuk akun dengan peran <strong>admin</strong> atau{' '}
            <strong>pemilik</strong>.
          </AlertDescription>
        </Alert>
      )}

      {(error || localError) && (
        <Alert variant="destructive" className="rounded-none">
          <AlertTitle>Kesalahan CMS</AlertTitle>
          <AlertDescription>{localError ?? error}</AlertDescription>
        </Alert>
      )}

      {publishSuccess && (
        <Alert className="rounded-none">
          <CheckCircle2 className="size-4" />
          <AlertTitle>Landing Page Ter-update</AlertTitle>
          <AlertDescription>{publishSuccess}</AlertDescription>
        </Alert>
      )}

      <Card className="rounded-none">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">1. Pilih Bagian Website</CardTitle>
          <CardDescription>Pilih seksi Landing Page yang ingin Anda ubah atau ganti gambarnya.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {sectionTabs.map((tab) => (
            <Button
              key={tab.key}
              type="button"
              variant={selectedSection === tab.key ? 'default' : 'outline'}
              size="sm"
              className="rounded-none"
              onClick={() => handleSelectSection(tab.key)}
            >
              {tab.label}
            </Button>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-6 px-4 pb-8 md:px-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-6 lg:col-span-7">
          <Card className="rounded-none">
            <CardHeader>
              <div className="flex items-center gap-2">
                <PencilLine className="text-primary size-4" />
                <CardTitle className="text-base">2. Edit {SECTION_LABELS[selectedSection]}</CardTitle>
              </div>
              <CardDescription>Perubahan langsung tercermin pada Preview Website di samping.</CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {selectedSection === 'hero' && (
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label htmlFor="cms-hero-eyebrow" className="text-xs font-semibold">
                        Eyebrow / Banner Label
                      </label>
                      <input
                        id="cms-hero-eyebrow"
                        type="text"
                        value={draft.hero.eyebrow ?? ''}
                        disabled={!isAdmin || isBusy}
                        onChange={(e) => handleHeroFieldChange('eyebrow', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="cms-hero-cta" className="text-xs font-semibold">
                        Label Tombol CTA
                      </label>
                      <input
                        id="cms-hero-cta"
                        type="text"
                        value={draft.hero.ctaLabel ?? ''}
                        disabled={!isAdmin || isBusy}
                        onChange={(e) => handleHeroFieldChange('ctaLabel', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="cms-hero-title" className="text-xs font-semibold">
                      Judul Utama (Hero Title)
                    </label>
                    <input
                      id="cms-hero-title"
                      type="text"
                      value={draft.hero.title}
                      disabled={!isAdmin || isBusy}
                      onChange={(e) => handleHeroFieldChange('title', e.target.value)}
                      className={`${INPUT_CLASS} font-semibold`}
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="cms-hero-subtitle" className="text-xs font-semibold">
                      Subjudul / Deskripsi Singkat
                    </label>
                    <textarea
                      id="cms-hero-subtitle"
                      rows={3}
                      value={draft.hero.subtitle ?? ''}
                      disabled={!isAdmin || isBusy}
                      onChange={(e) => handleHeroFieldChange('subtitle', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <CmsImageUploader
                    id="cms-hero-image"
                    label="Gambar Banner Hero"
                    section="hero"
                    value={draft.hero.imageUrl ?? ''}
                    disabled={!isAdmin || isBusy}
                    onError={(msg) => setLocalError(msg)}
                    onChange={(nextUrl) => handleHeroFieldChange('imageUrl', nextUrl)}
                  />

                  <SortableStringListInput
                    label="Poin Unggulan Hero"
                    values={draft.hero.highlights ?? []}
                    disabled={!isAdmin || isBusy}
                    maxItems={5}
                    maxLength={40}
                    placeholder="Misal: Online atau Offline"
                    addLabel="Tambah Poin"
                    onChange={handleHighlightsChange}
                  />
                </div>
              )}

              {selectedSection === 'programs' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-muted-foreground text-xs">
                      Langsung terhubung ke endpoint <code className="font-mono">/api/v1/programs</code>. Perubahan
                      langsung tersimpan ke database.
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-none"
                        disabled={programsQuery.isFetching}
                        onClick={() => void programsQuery.refetch()}
                      >
                        <RefreshCw className={programsQuery.isFetching ? 'size-3.5 animate-spin' : 'size-3.5'} />
                        Refresh
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="rounded-none"
                        disabled={!isAdmin}
                        onClick={() => {
                          setEditingProgram(null);
                          setProgramDialogOpen(true);
                        }}
                      >
                        <Plus className="size-4" />
                        Tambah Program
                      </Button>
                    </div>
                  </div>

                  {programsQuery.isLoading ? (
                    <div className={PREVIEW_BOX_CLASS}>Memuat daftar program dari API...</div>
                  ) : programsQuery.isError ? (
                    <div className="border-destructive/40 text-destructive rounded-none border p-4 text-xs">
                      {getErrorMessage(programsQuery.error, 'Gagal memuat daftar program.')}
                    </div>
                  ) : livePrograms.length === 0 ? (
                    <div className={PREVIEW_BOX_CLASS}>Belum ada program kelas di database.</div>
                  ) : (
                    <DndContext sensors={tutorSensors} collisionDetection={closestCenter} onDragEnd={handleProgramDragEnd}>
                      <SortableContext
                        items={livePrograms.map((program) => program.programId)}
                        strategy={verticalListSortingStrategy}
                      >
                        <div className="space-y-3">
                          {livePrograms.map((program) => (
                            <SortableProgramCard
                              key={program.programId}
                              program={program}
                              disabled={!isAdmin}
                              formatRupiah={formatProgramRupiah}
                              onEdit={() => {
                                setEditingProgram(program);
                                setProgramDialogOpen(true);
                              }}
                              onDelete={() => setDeletingProgram(program)}
                            />
                          ))}
                        </div>
                      </SortableContext>
                    </DndContext>
                  )}
                </div>
              )}

              {selectedSection === 'brochures' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-muted-foreground text-xs">Maksimal 12 brosur atau banner informasi.</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-none"
                      disabled={!isAdmin || isBusy || brochures.length >= 12}
                      onClick={() => {
                        setPublishSuccess(null);
                        setDraft((prev) => ({
                          ...prev,
                          brochures: [...(prev.brochures ?? []), createEmptyBrochure((prev.brochures ?? []).length)],
                        }));
                      }}
                    >
                      <Plus className="size-4" />
                      Tambah Brosur
                    </Button>
                  </div>

                  {brochures.map((brochure, idx) => (
                    <div key={brochure.id || `b-${idx}`} className={ITEM_BOX_CLASS}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-primary text-xs font-bold">Brosur #{idx + 1}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive rounded-none"
                          disabled={!isAdmin || isBusy}
                          onClick={() => {
                            setPublishSuccess(null);
                            setDraft((prev) => ({
                              ...prev,
                              brochures: (prev.brochures ?? []).filter((_, i) => i !== idx),
                            }));
                          }}
                        >
                          <Trash2 className="size-4" />
                          Hapus
                        </Button>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <input
                          type="text"
                          placeholder="Judul Brosur"
                          value={brochure.title}
                          disabled={!isAdmin || isBusy}
                          onChange={(e) => handleBrochureChange(idx, 'title', e.target.value)}
                          className={INPUT_CLASS}
                        />
                        <input
                          type="text"
                          placeholder="Nama file unduhan (misal: brosur-2026.webp)"
                          value={brochure.filename ?? ''}
                          disabled={!isAdmin || isBusy}
                          onChange={(e) => handleBrochureChange(idx, 'filename', e.target.value)}
                          className={INPUT_CLASS}
                        />
                      </div>

                      <textarea
                        rows={2}
                        placeholder="Subjudul / keterangan singkat brosur"
                        value={brochure.subtitle ?? ''}
                        disabled={!isAdmin || isBusy}
                        onChange={(e) => handleBrochureChange(idx, 'subtitle', e.target.value)}
                        className={INPUT_CLASS}
                      />

                      <CmsImageUploader
                        id={`cms-brochure-image-${idx}`}
                        label="Gambar Brosur / Banner"
                        section="brochures"
                        value={brochure.imageUrl}
                        disabled={!isAdmin || isBusy}
                        onError={(msg) => setLocalError(msg)}
                        onChange={(nextUrl) => handleBrochureChange(idx, 'imageUrl', nextUrl)}
                      />
                    </div>
                  ))}
                </div>
              )}

              {selectedSection === 'tutors' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-muted-foreground text-xs">
                      Maksimal 24 Laoshi. Tarik ikon titik enam untuk mengubah urutan tampil di website.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-none"
                        disabled={!isAdmin || isBusy}
                        onClick={() => {
                          setPublishSuccess(null);
                          setDraft((prev) => ({
                            ...prev,
                            tutors: cloneContent({ ...prev, tutors: [] }).tutors,
                          }));
                          toast.success('Data bawaan 6 Laoshi berhasil dimuat ke draf.');
                        }}
                      >
                        <RotateCcw className="size-3.5" />
                        Isi Data Bawaan
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-none"
                        disabled={!isAdmin || isBusy || draft.tutors.length >= 24}
                        onClick={() => {
                          setPublishSuccess(null);
                          setDraft((prev) => ({
                            ...prev,
                            tutors: [...prev.tutors, createEmptyTutor(prev.tutors.length)],
                          }));
                        }}
                      >
                        <Plus className="size-4" />
                        Tambah Laoshi
                      </Button>
                    </div>
                  </div>

                  <DndContext sensors={tutorSensors} collisionDetection={closestCenter} onDragEnd={handleTutorDragEnd}>
                    <SortableContext
                      items={draft.tutors.map((tut, idx) => tut.id || `tutor-idx-${idx}`)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="space-y-4">
                        {draft.tutors.map((tut, idx) => {
                          const sortId = tut.id || `tutor-idx-${idx}`;
                          return (
                            <SortableTutorCard
                              key={sortId}
                              sortId={sortId}
                              tutor={tut}
                              index={idx}
                              disabled={!isAdmin || isBusy}
                              onFieldChange={(field, value) => handleTutorChange(idx, field, value)}
                              onCredentialsChange={(nextCredentials) =>
                                handleTutorCredentialsListChange(idx, nextCredentials)
                              }
                              onError={(msg) => setLocalError(msg)}
                              onRemove={() => {
                                setPublishSuccess(null);
                                setDraft((prev) => ({
                                  ...prev,
                                  tutors: prev.tutors.filter((_, i) => i !== idx),
                                }));
                              }}
                            />
                          );
                        })}
                      </div>
                    </SortableContext>
                  </DndContext>
                </div>
              )}

              {selectedSection === 'activities' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-muted-foreground text-xs">Galeri dokumentasi kegiatan belajar &amp; acara.</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-none"
                      disabled={!isAdmin || isBusy || activities.length >= 24}
                      onClick={() => {
                        setPublishSuccess(null);
                        setDraft((prev) => ({
                          ...prev,
                          activities: [...(prev.activities ?? []), createEmptyActivity((prev.activities ?? []).length)],
                        }));
                      }}
                    >
                      <Plus className="size-4" />
                      Tambah Kegiatan
                    </Button>
                  </div>

                  {activities.map((activity, idx) => (
                    <div key={activity.id || `act-${idx}`} className={ITEM_BOX_CLASS}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-primary text-xs font-bold">Kegiatan #{idx + 1}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive rounded-none"
                          disabled={!isAdmin || isBusy}
                          onClick={() => {
                            setPublishSuccess(null);
                            setDraft((prev) => ({
                              ...prev,
                              activities: (prev.activities ?? []).filter((_, i) => i !== idx),
                            }));
                          }}
                        >
                          <Trash2 className="size-4" />
                          Hapus
                        </Button>
                      </div>

                      <input
                        type="text"
                        placeholder="Judul Kegiatan"
                        value={activity.title}
                        disabled={!isAdmin || isBusy}
                        onChange={(e) => handleActivityChange(idx, 'title', e.target.value)}
                        className={INPUT_CLASS}
                      />

                      <textarea
                        rows={2}
                        placeholder="Keterangan / caption kegiatan"
                        value={activity.caption ?? ''}
                        disabled={!isAdmin || isBusy}
                        onChange={(e) => handleActivityChange(idx, 'caption', e.target.value)}
                        className={INPUT_CLASS}
                      />

                      <CmsImageUploader
                        id={`cms-activity-image-${idx}`}
                        label="Foto Dokumentasi Kegiatan"
                        section="activities"
                        value={activity.imageUrl}
                        disabled={!isAdmin || isBusy}
                        onError={(msg) => setLocalError(msg)}
                        onChange={(nextUrl) => handleActivityChange(idx, 'imageUrl', nextUrl)}
                      />
                    </div>
                  ))}
                </div>
              )}

              {selectedSection === 'alumniStories' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-muted-foreground text-xs">Maksimal 12 kisah sukses alumni.</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-none"
                      disabled={!isAdmin || isBusy || alumniStories.length >= 12}
                      onClick={() => {
                        setPublishSuccess(null);
                        setDraft((prev) => ({
                          ...prev,
                          alumniStories: [
                            ...(prev.alumniStories ?? []),
                            createEmptyAlumniStory((prev.alumniStories ?? []).length),
                          ],
                        }));
                      }}
                    >
                      <Plus className="size-4" />
                      Tambah Cerita Alumni
                    </Button>
                  </div>

                  {alumniStories.map((story, idx) => (
                    <div key={story.id || `alum-${idx}`} className={ITEM_BOX_CLASS}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-primary text-xs font-bold">Alumni #{idx + 1}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive rounded-none"
                          disabled={!isAdmin || isBusy}
                          onClick={() => {
                            setPublishSuccess(null);
                            setDraft((prev) => ({
                              ...prev,
                              alumniStories: (prev.alumniStories ?? []).filter((_, i) => i !== idx),
                            }));
                          }}
                        >
                          <Trash2 className="size-4" />
                          Hapus
                        </Button>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <input
                          type="text"
                          placeholder="Nama Alumni"
                          value={story.name}
                          disabled={!isAdmin || isBusy}
                          onChange={(e) => handleAlumniStoryChange(idx, 'name', e.target.value)}
                          className={INPUT_CLASS}
                        />
                        <input
                          type="text"
                          placeholder="Pencapaian (misal: Lolos Beasiswa S1 China)"
                          value={story.achievement}
                          disabled={!isAdmin || isBusy}
                          onChange={(e) => handleAlumniStoryChange(idx, 'achievement', e.target.value)}
                          className={INPUT_CLASS}
                        />
                      </div>

                      <textarea
                        rows={2}
                        placeholder="Kutipan / cerita singkat alumni"
                        value={story.quote}
                        disabled={!isAdmin || isBusy}
                        onChange={(e) => handleAlumniStoryChange(idx, 'quote', e.target.value)}
                        className={INPUT_CLASS}
                      />

                      <CmsImageUploader
                        id={`cms-alumni-cover-${idx}`}
                        label="Gambar Cover (Tampilan Depan Kartu Alumni)"
                        section="alumniStories"
                        value={story.coverImageUrl}
                        disabled={!isAdmin || isBusy}
                        onError={(msg) => setLocalError(msg)}
                        onChange={(nextUrl) => handleAlumniStoryChange(idx, 'coverImageUrl', nextUrl)}
                      />

                      <SortableSlideUploader
                        slides={story.slides ?? []}
                        coverImageUrl={story.coverImageUrl}
                        disabled={!isAdmin || isBusy}
                        maxSlides={12}
                        onChangeSlides={(nextSlides) => handleAlumniSlidesListChange(idx, nextSlides)}
                        onChangeCover={(nextCoverUrl) => handleAlumniStoryChange(idx, 'coverImageUrl', nextCoverUrl)}
                        onError={(msg) => setLocalError(msg)}
                      />
                    </div>
                  ))}
                </div>
              )}

              {selectedSection === 'testimonials' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-muted-foreground text-xs">Maksimal 24 testimoni siswa.</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-none"
                      disabled={!isAdmin || isBusy || testimonials.length >= 24}
                      onClick={() => {
                        setPublishSuccess(null);
                        setDraft((prev) => ({
                          ...prev,
                          testimonials: [
                            ...(prev.testimonials ?? []),
                            createEmptyTestimonial((prev.testimonials ?? []).length),
                          ],
                        }));
                      }}
                    >
                      <Plus className="size-4" />
                      Tambah Testimoni
                    </Button>
                  </div>

                  {testimonials.map((item, idx) => (
                    <div key={item.id || `testi-${idx}`} className={ITEM_BOX_CLASS}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-primary text-xs font-bold">Testimoni #{idx + 1}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive rounded-none"
                          disabled={!isAdmin || isBusy}
                          onClick={() => {
                            setPublishSuccess(null);
                            setDraft((prev) => ({
                              ...prev,
                              testimonials: (prev.testimonials ?? []).filter((_, i) => i !== idx),
                            }));
                          }}
                        >
                          <Trash2 className="size-4" />
                          Hapus
                        </Button>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <input
                          type="text"
                          placeholder="Nama Siswa"
                          value={item.name}
                          disabled={!isAdmin || isBusy}
                          onChange={(e) => handleTestimonialChange(idx, 'name', e.target.value)}
                          className={INPUT_CLASS}
                        />
                        <input
                          type="text"
                          placeholder="Program / Peran"
                          value={item.roleOrProgram ?? ''}
                          disabled={!isAdmin || isBusy}
                          onChange={(e) => handleTestimonialChange(idx, 'roleOrProgram', e.target.value)}
                          className={INPUT_CLASS}
                        />
                      </div>

                      <textarea
                        rows={2}
                        placeholder="Isi testimoni siswa"
                        value={item.quote}
                        disabled={!isAdmin || isBusy}
                        onChange={(e) => handleTestimonialChange(idx, 'quote', e.target.value)}
                        className={INPUT_CLASS}
                      />

                      <CmsImageUploader
                        id={`cms-testimonial-image-${idx}`}
                        label="Gambar / Screenshot Testimoni (opsional)"
                        section="testimonials"
                        value={item.imageUrl ?? ''}
                        disabled={!isAdmin || isBusy}
                        onError={(msg) => setLocalError(msg)}
                        onChange={(nextUrl) => handleTestimonialChange(idx, 'imageUrl', nextUrl)}
                      />
                    </div>
                  ))}
                </div>
              )}

              {selectedSection === 'faqs' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-muted-foreground text-xs">Maksimal 20 pertanyaan FAQ.</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-none"
                      disabled={!isAdmin || isBusy || faqs.length >= 20}
                      onClick={() => {
                        setPublishSuccess(null);
                        setDraft((prev) => ({
                          ...prev,
                          faqs: [...(prev.faqs ?? []), createEmptyFaq((prev.faqs ?? []).length)],
                        }));
                      }}
                    >
                      <Plus className="size-4" />
                      Tambah FAQ
                    </Button>
                  </div>

                  {faqs.map((faq, idx) => (
                    <div key={faq.id || `faq-${idx}`} className={ITEM_BOX_CLASS}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-primary text-xs font-bold">FAQ #{idx + 1}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive rounded-none"
                          disabled={!isAdmin || isBusy}
                          onClick={() => {
                            setPublishSuccess(null);
                            setDraft((prev) => ({
                              ...prev,
                              faqs: (prev.faqs ?? []).filter((_, i) => i !== idx),
                            }));
                          }}
                        >
                          <Trash2 className="size-4" />
                          Hapus
                        </Button>
                      </div>

                      <input
                        type="text"
                        placeholder="Pertanyaan"
                        value={faq.question}
                        disabled={!isAdmin || isBusy}
                        onChange={(e) => handleFaqChange(idx, 'question', e.target.value)}
                        className={INPUT_CLASS}
                      />

                      <textarea
                        rows={3}
                        placeholder="Jawaban"
                        value={faq.answer}
                        disabled={!isAdmin || isBusy}
                        onChange={(e) => handleFaqChange(idx, 'answer', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                  ))}
                </div>
              )}

              {selectedSection === 'contact' && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label htmlFor="cms-contact-wa" className="text-xs font-semibold">
                      Nomor WhatsApp
                    </label>
                    <input
                      id="cms-contact-wa"
                      type="text"
                      value={draft.contact.whatsapp}
                      disabled={!isAdmin || isBusy}
                      onChange={(e) => handleContactFieldChange('whatsapp', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="cms-contact-ig" className="text-xs font-semibold">
                      Username Instagram
                    </label>
                    <input
                      id="cms-contact-ig"
                      type="text"
                      value={draft.contact.instagram ?? ''}
                      disabled={!isAdmin || isBusy}
                      onChange={(e) => handleContactFieldChange('instagram', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="cms-contact-tiktok" className="text-xs font-semibold">
                      Username TikTok
                    </label>
                    <input
                      id="cms-contact-tiktok"
                      type="text"
                      value={draft.contact.tiktok ?? ''}
                      disabled={!isAdmin || isBusy}
                      onChange={(e) => handleContactFieldChange('tiktok', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="cms-contact-addr" className="text-xs font-semibold">
                      Alamat Studio / Kursus
                    </label>
                    <textarea
                      id="cms-contact-addr"
                      rows={3}
                      value={draft.contact.address ?? ''}
                      disabled={!isAdmin || isBusy}
                      onChange={(e) => handleContactFieldChange('address', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-6 lg:col-span-5">
          <Card className="rounded-none">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Eye className="text-primary size-4" />
                  <CardTitle className="text-base">3. Preview • {SECTION_LABELS[selectedSection]}</CardTitle>
                </div>
                <CardDescription>Menampilkan pratinjau bagian yang sedang dibuka di nomor 1.</CardDescription>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="rounded-none"
                onClick={() => setShowPreview((prev) => !prev)}
              >
                {showPreview ? 'Sembunyikan' : 'Tampilkan'}
              </Button>
            </CardHeader>

            {showPreview && (
              <CardContent className="space-y-3">
                {selectedSection === 'hero' && (
                  <div className={PREVIEW_BOX_CLASS}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {draft.hero.eyebrow && (
                        <Badge variant="outline" className="rounded-none">
                          {draft.hero.eyebrow}
                        </Badge>
                      )}
                      {draft.hero.ctaLabel && (
                        <Badge variant="secondary" className="rounded-none">
                          CTA: {draft.hero.ctaLabel}
                        </Badge>
                      )}
                    </div>
                    <h2 className="text-primary text-lg leading-snug font-bold">{draft.hero.title || 'Judul Hero'}</h2>
                    {draft.hero.subtitle && (
                      <p className="text-muted-foreground text-xs leading-relaxed">{draft.hero.subtitle}</p>
                    )}
                    {previewHeroImage && (
                      <div className="bg-background border p-1.5">
                        <img
                          src={previewHeroImage}
                          alt={draft.hero.title || 'Preview Banner'}
                          className="h-auto max-h-80 w-full rounded-none object-contain"
                        />
                      </div>
                    )}
                    {draft.hero.highlights.length > 0 && (
                      <ul className="space-y-1 text-xs">
                        {draft.hero.highlights.map((h, i) => (
                          <li key={`${h}-${i}`}>• {h}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {selectedSection === 'programs' && (
                  <div className="space-y-2.5">
                    {livePrograms.filter((program) => program.isActive).length === 0 ? (
                      <div className={PREVIEW_BOX_CLASS}>Belum ada program aktif di database.</div>
                    ) : (
                      livePrograms
                        .filter((program) => program.isActive)
                        .map((program) => (
                          <div key={program.programId} className={PREVIEW_BOX_CLASS}>
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              <span className="text-primary font-bold">{program.programName}</span>
                              <Badge variant="secondary" className="rounded-none">
                                {program.programType}
                              </Badge>
                            </div>
                            <div className="text-foreground font-semibold">
                              {formatProgramRupiah(program.priceIdr)}{' '}
                              <span className="text-muted-foreground font-normal">
                                ({program.sessionCount} sesi • {program.availableModes})
                              </span>
                            </div>
                            {program.packageComponents && (
                              <p className="text-muted-foreground leading-relaxed">{program.packageComponents}</p>
                            )}
                          </div>
                        ))
                    )}
                  </div>
                )}

                {selectedSection === 'brochures' && (
                  <div className="space-y-2.5">
                    {brochures.length === 0 ? (
                      <div className={PREVIEW_BOX_CLASS}>Belum ada brosur pada draf.</div>
                    ) : (
                      brochures.map((brochure, idx) => {
                        const brochureImg = safeImageUrl(brochure.imageUrl);
                        return (
                          <div key={brochure.id || `prev-bro-${idx}`} className={PREVIEW_BOX_CLASS}>
                            <span className="text-primary font-semibold">{brochure.title || `Brosur #${idx + 1}`}</span>
                            {brochure.subtitle && <p className="text-muted-foreground">{brochure.subtitle}</p>}
                            {brochureImg && (
                              <div className="bg-background border p-1.5">
                                <img
                                  src={brochureImg}
                                  alt={brochure.title}
                                  className="h-auto max-h-80 w-full rounded-none object-contain"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {selectedSection === 'tutors' && (
                  <div className="space-y-2.5">
                    {draft.tutors.length === 0 ? (
                      <div className={PREVIEW_BOX_CLASS}>Belum ada data pengajar pada draf.</div>
                    ) : (
                      draft.tutors.map((tut, idx) => {
                        const tutorImg = safeImageUrl(tut.photoUrl);
                        return (
                          <div key={tut.id || `prev-tut-${idx}`} className={PREVIEW_BOX_CLASS}>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-primary font-semibold">{tut.name || 'Laoshi'}</span>
                              <Badge variant="outline" className="rounded-none">
                                {tut.mode}
                              </Badge>
                            </div>
                            {tut.role && <p className="text-foreground text-[11px]">{tut.role}</p>}
                            {tutorImg && (
                              <div className="bg-background border p-1.5">
                                <img
                                  src={tutorImg}
                                  alt={tut.name}
                                  className="h-auto max-h-72 w-full rounded-none object-contain"
                                />
                              </div>
                            )}
                            {tut.credentials && tut.credentials.length > 0 && (
                              <ul className="text-muted-foreground space-y-0.5 text-[11px]">
                                {tut.credentials.map((cred, cIdx) => (
                                  <li key={`${cred}-${cIdx}`}>• {cred}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {selectedSection === 'activities' && (
                  <div className="space-y-2.5">
                    {activities.length === 0 ? (
                      <div className={PREVIEW_BOX_CLASS}>Belum ada dokumentasi kegiatan pada draf.</div>
                    ) : (
                      activities.map((activity, idx) => {
                        const actImg = safeImageUrl(activity.imageUrl);
                        return (
                          <div key={activity.id || `prev-act-${idx}`} className={PREVIEW_BOX_CLASS}>
                            <span className="text-primary font-semibold">
                              {activity.title || `Kegiatan #${idx + 1}`}
                            </span>
                            {activity.caption && <p className="text-muted-foreground">{activity.caption}</p>}
                            {actImg && (
                              <div className="bg-background border p-1.5">
                                <img
                                  src={actImg}
                                  alt={activity.title}
                                  className="h-auto max-h-80 w-full rounded-none object-contain"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {selectedSection === 'alumniStories' && (
                  <div className="space-y-2.5">
                    {alumniStories.length === 0 ? (
                      <div className={PREVIEW_BOX_CLASS}>Belum ada cerita alumni pada draf.</div>
                    ) : (
                      alumniStories.map((story, idx) => {
                        const coverImg = safeImageUrl(story.coverImageUrl);
                        return (
                          <div key={story.id || `prev-alum-${idx}`} className={PREVIEW_BOX_CLASS}>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-primary font-semibold">{story.name || `Alumni #${idx + 1}`}</span>
                              <Badge variant="outline" className="rounded-none">
                                {story.slides.length} slide
                              </Badge>
                            </div>
                            {story.achievement && <p className="font-medium">{story.achievement}</p>}
                            {story.quote && <p className="text-muted-foreground">“{story.quote}”</p>}
                            {coverImg && (
                              <div className="bg-background border p-1.5">
                                <img
                                  src={coverImg}
                                  alt={story.name}
                                  className="h-auto max-h-80 w-full rounded-none object-contain"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {selectedSection === 'testimonials' && (
                  <div className="space-y-2.5">
                    {testimonials.length === 0 ? (
                      <div className={PREVIEW_BOX_CLASS}>Belum ada testimoni pada draf.</div>
                    ) : (
                      testimonials.map((item, idx) => {
                        const testiImg = safeImageUrl(item.imageUrl);
                        return (
                          <div key={item.id || `prev-testi-${idx}`} className={PREVIEW_BOX_CLASS}>
                            <span className="text-primary font-semibold">{item.name || `Siswa #${idx + 1}`}</span>
                            {item.roleOrProgram && <p className="text-muted-foreground">{item.roleOrProgram}</p>}
                            {item.quote && <p>“{item.quote}”</p>}
                            {testiImg && (
                              <div className="bg-background border p-1.5">
                                <img
                                  src={testiImg}
                                  alt={item.name}
                                  className="h-auto max-h-72 w-full rounded-none object-contain"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {selectedSection === 'faqs' && (
                  <div className="space-y-2.5">
                    {faqs.length === 0 ? (
                      <div className={PREVIEW_BOX_CLASS}>Belum ada FAQ pada draf.</div>
                    ) : (
                      faqs.map((faq, idx) => (
                        <div key={faq.id || `prev-faq-${idx}`} className={PREVIEW_BOX_CLASS}>
                          <p className="text-primary font-semibold">{faq.question || `Pertanyaan #${idx + 1}`}</p>
                          <p className="text-muted-foreground">{faq.answer || '-'}</p>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {selectedSection === 'contact' && (
                  <div className={PREVIEW_BOX_CLASS}>
                    <div>
                      <span className="font-semibold">WhatsApp:</span> {draft.contact.whatsapp || '-'}
                    </div>
                    <div>
                      <span className="font-semibold">Instagram:</span> {draft.contact.instagram || '-'}
                    </div>
                    <div>
                      <span className="font-semibold">TikTok:</span> {draft.contact.tiktok || '-'}
                    </div>
                    <div>
                      <span className="font-semibold">Alamat:</span> {draft.contact.address || '-'}
                    </div>
                  </div>
                )}
              </CardContent>
            )}
          </Card>

          <Card className="border-primary/40 rounded-none">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">4. Publikasikan</CardTitle>
              <CardDescription>
                Jika preview sudah sesuai, klik tombol di bawah untuk menyimpan perubahan ke database dan memperbarui
                Landing Page.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                type="button"
                size="sm"
                className="w-full rounded-none sm:w-auto"
                disabled={!isAdmin || isBusy}
                onClick={() => setConfirmPublish(true)}
              >
                <Send className="size-4" />
                Publikasikan
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <ProgramFormDialog
        open={programDialogOpen}
        onOpenChange={(open) => {
          setProgramDialogOpen(open);
          if (!open) setEditingProgram(null);
        }}
        editingProgram={editingProgram}
        onSubmitValues={handleProgramSubmit}
        isSubmitting={createProgram.isPending || updateProgram.isPending}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingProgram)}
        onOpenChange={(open) => {
          if (!open) setDeletingProgram(null);
        }}
        title="Hapus Program?"
        description={`Program "${deletingProgram?.programName ?? ''}" akan dihapus dari database.`}
        onConfirm={handleConfirmDeleteProgram}
        isDeleting={deleteProgram.isPending}
      />

      <Dialog open={confirmPublish} onOpenChange={(open) => !publishing && setConfirmPublish(open)}>
        <DialogContent className="rounded-none sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Publikasikan Perubahan?</DialogTitle>
            <DialogDescription>
              Seluruh perubahan pada draf akan disimpan ke database dan langsung tampil di Landing Page.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => void handlePublishToDatabase(e)}>
            <DialogFooter className="mt-4 gap-2 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-none"
                disabled={publishing}
                onClick={() => setConfirmPublish(false)}
              >
                Tidak (Edit Lagi)
              </Button>
              <Button type="submit" className="rounded-none" disabled={publishing || !isAdmin}>
                <Send className="size-4" />
                {publishing ? 'Menyimpan...' : 'Simpan ke Database'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminCmsPage;
