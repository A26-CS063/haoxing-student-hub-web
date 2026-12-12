import React, { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Eye,
  PencilLine,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useAuth } from '@/context/AuthContext';
import { useCms } from '@/context/CmsContext';
import { safeImageUrl } from '@/lib/cms/links';
import { SESSION_KEY } from '@/services/auth/sessionStore';
import type { SiteContent } from '@/types/cms.types';

type WebsiteSectionKey = 'hero' | 'programs' | 'tutors' | 'contact';

const SECTION_LABELS: Record<WebsiteSectionKey, string> = {
  hero: 'Hero & Banner',
  programs: 'Program Kelas',
  tutors: 'Pengajar / Laoshi',
  contact: 'Kontak',
};

const MAX_CMS_PAYLOAD_BYTES = 100 * 1024;
const MAX_CMS_IMAGE_BYTES = 4 * 1024 * 1024;
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const RAW_API_BASE =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'https://haoxing-core-api.vercel.app';
const API_BASE_URL = RAW_API_BASE.trim().replace(/\/+$/, '');

interface StrictCmsPayload {
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    highlights: string[];
    imageUrl: string;
  };
  programs: Array<{
    id?: string;
    name: string;
    description: string;
    tag: string;
    priceLabel: string;
    priceNote: string;
    features: string[];
  }>;
  tutors: Array<{
    id?: string;
    name: string;
    mode: 'online' | 'offline';
    credentials: string[];
  }>;
  contact: {
    address: string;
    whatsapp: string;
    instagram: string;
  };
}

function getApiBaseV1(): string {
  return API_BASE_URL.endsWith('/api/v1')
    ? API_BASE_URL
    : `${API_BASE_URL}/api/v1`;
}

function toStrictCmsPayload(source: SiteContent): StrictCmsPayload {
  return {
    hero: {
      eyebrow: source.hero.eyebrow ?? '',
      title: source.hero.title ?? '',
      subtitle: source.hero.subtitle ?? '',
      ctaLabel: source.hero.ctaLabel ?? '',
      highlights: (source.hero.highlights ?? []).slice(0, 5),
      imageUrl: source.hero.imageUrl ?? '',
    },
    programs: (source.programs ?? []).slice(0, 12).map((p) => ({
      ...(p.id ? { id: p.id } : {}),
      name: p.name ?? '',
      description: p.description ?? '',
      tag: p.tag ?? '',
      priceLabel: p.priceLabel ?? '',
      priceNote: p.priceNote ?? '',
      features: (p.features ?? []).slice(0, 10),
    })),
    tutors: (source.tutors ?? []).slice(0, 24).map((t) => ({
      ...(t.id ? { id: t.id } : {}),
      name: t.name ?? '',
      mode: t.mode === 'offline' ? 'offline' : 'online',
      credentials: (t.credentials ?? []).slice(0, 6),
    })),
    contact: {
      address: source.contact.address ?? '',
      whatsapp: source.contact.whatsapp ?? '',
      instagram: source.contact.instagram ?? '',
    },
  };
}

function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw =
      window.localStorage.getItem(SESSION_KEY) ??
      window.localStorage.getItem('hsh.session');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { accessToken?: string };
    return parsed.accessToken?.trim() || null;
  } catch {
    return null;
  }
}

async function uploadCmsImageToBackend(file: File): Promise<string> {
  const token = getAccessToken();
  if (!token) {
    throw new Error('Sesi login tidak ditemukan. Silakan login ulang sebagai Admin.');
  }

  const formData = new FormData();
  formData.append('image', file);

  const response = await fetch(`${getApiBaseV1()}/cms/image`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const data = (await response.json().catch(() => ({}))) as {
    message?: string;
    imageUrl?: string;
    url?: string;
    data?: {
      imageUrl?: string;
      url?: string;
    };
  };

  if (!response.ok) {
    throw new Error(
      data.message || `Gagal mengunggah gambar (HTTP ${response.status})`,
    );
  }

  const resolvedUrl =
    data.imageUrl ?? data.url ?? data.data?.imageUrl ?? data.data?.url ?? '';

  if (!resolvedUrl) {
    throw new Error('Server mengunggah gambar tetapi tidak mengembalikan URL gambar.');
  }

  return resolvedUrl;
}

async function putCmsContentToBackend(payload: StrictCmsPayload): Promise<void> {
  const token = getAccessToken();
  if (!token) {
    throw new Error('Sesi login tidak ditemukan. Silakan login ulang sebagai Admin.');
  }

  const response = await fetch(`${getApiBaseV1()}/cms/content`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as {
    message?: string;
    errors?: string[];
  };

  if (!response.ok) {
    const detail =
      Array.isArray(data.errors) && data.errors.length > 0
        ? ` (${data.errors[0]})`
        : '';
    throw new Error(
      (data.message || `Gagal menyimpan konten CMS (HTTP ${response.status})`) + detail,
    );
  }
}

function cloneContent(source: SiteContent): SiteContent {
  return JSON.parse(JSON.stringify(source)) as SiteContent;
}

function createEmptyProgram(index: number) {
  return {
    id: `prog-${Date.now()}-${index}`,
    name: '',
    description: '',
    tag: '',
    priceLabel: '',
    priceNote: '',
    features: [] as string[],
  };
}

function createEmptyTutor(index: number) {
  return {
    id: `tut-${Date.now()}-${index}`,
    name: '',
    mode: 'online' as const,
    credentials: [] as string[],
  };
}

export const AdminCmsPage: React.FC = () => {
  const { role } = useAuth();
  const { content, loading, error, refreshContent } = useCms();

  // Pilih Bagian Website
  const [selectedSection, setSelectedSection] = useState<WebsiteSectionKey>('hero');

  // State draf lokal untuk Edit Teks, Gambar, Banner & Preview Website
  const [draft, setDraft] = useState<SiteContent>(() => cloneContent(content));
  const [showPreview, setShowPreview] = useState<boolean>(true);
  const [confirmPublish, setConfirmPublish] = useState<boolean>(false);

  // Input bantu array teks
  const [highlightsText, setHighlightsText] = useState<string>(
    content.hero.highlights.join('\n'),
  );

  const [uploadingImage, setUploadingImage] = useState<boolean>(false);
  const [publishing, setPublishing] = useState<boolean>(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [publishSuccess, setPublishSuccess] = useState<string | null>(null);

  useEffect(() => {
    const cloned = cloneContent(content);
    setDraft(cloned);
    setHighlightsText(cloned.hero.highlights.join('\n'));
  }, [content]);

  const isAdmin = role === 'admin';
  const isBusy = loading || uploadingImage || publishing;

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
    setLocalError(null);
    setPublishSuccess(null);
  }

  function handleHeroFieldChange(
    field: 'eyebrow' | 'title' | 'subtitle' | 'ctaLabel' | 'imageUrl',
    value: string,
  ) {
    setPublishSuccess(null);
    setLocalError(null);
    setDraft((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        [field]: value,
      },
    }));
  }

  async function handleHeroImageFileChange(
    e: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setLocalError(null);
    setPublishSuccess(null);

    if (!isAdmin) {
      setLocalError('Hanya peran Admin yang dapat mengunggah gambar CMS.');
      return;
    }

    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
      setLocalError('Format gambar tidak didukung. Gunakan JPG, PNG, atau WebP.');
      return;
    }

    if (file.size > MAX_CMS_IMAGE_BYTES) {
      setLocalError('Ukuran gambar melebihi batas maksimum 4 MB.');
      return;
    }

    setUploadingImage(true);
    try {
      const uploadedUrl = await uploadCmsImageToBackend(file);
      handleHeroFieldChange('imageUrl', uploadedUrl);
      setPublishSuccess(
        'Gambar berhasil diunggah. Periksa preview lalu klik Publikasikan untuk menyimpan ke database.',
      );
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Gagal mengunggah gambar CMS.',
      );
    } finally {
      setUploadingImage(false);
    }
  }

  function handleHighlightsChange(rawText: string) {
    setPublishSuccess(null);
    setLocalError(null);
    setHighlightsText(rawText);
    const items = rawText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 5);

    setDraft((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        highlights: items,
      },
    }));
  }

  function handleProgramChange(
    index: number,
    field: 'name' | 'description' | 'tag' | 'priceLabel' | 'priceNote',
    value: string,
  ) {
    setPublishSuccess(null);
    setDraft((prev) => {
      const nextPrograms = [...prev.programs];
      if (!nextPrograms[index]) return prev;
      nextPrograms[index] = {
        ...nextPrograms[index],
        [field]: value,
      };
      return { ...prev, programs: nextPrograms };
    });
  }

  function handleProgramFeaturesChange(index: number, rawLines: string) {
    setPublishSuccess(null);
    const features = rawLines
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 10);

    setDraft((prev) => {
      const nextPrograms = [...prev.programs];
      if (!nextPrograms[index]) return prev;
      nextPrograms[index] = {
        ...nextPrograms[index],
        features,
      };
      return { ...prev, programs: nextPrograms };
    });
  }

  function handleAddProgram() {
    setPublishSuccess(null);
    setDraft((prev) => {
      if (prev.programs.length >= 12) return prev;
      return {
        ...prev,
        programs: [...prev.programs, createEmptyProgram(prev.programs.length)],
      };
    });
  }

  function handleRemoveProgram(index: number) {
    setPublishSuccess(null);
    setDraft((prev) => ({
      ...prev,
      programs: prev.programs.filter((_, idx) => idx !== index),
    }));
  }

  function handleTutorChange(
    index: number,
    field: 'name' | 'mode',
    value: string,
  ) {
    setPublishSuccess(null);
    setDraft((prev) => {
      const nextTutors = [...prev.tutors];
      if (!nextTutors[index]) return prev;
      nextTutors[index] = {
        ...nextTutors[index],
        [field]:
          field === 'mode' ? (value === 'offline' ? 'offline' : 'online') : value,
      };
      return { ...prev, tutors: nextTutors };
    });
  }

  function handleTutorCredentialsChange(index: number, rawLines: string) {
    setPublishSuccess(null);
    const credentials = rawLines
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 6);

    setDraft((prev) => {
      const nextTutors = [...prev.tutors];
      if (!nextTutors[index]) return prev;
      nextTutors[index] = {
        ...nextTutors[index],
        credentials,
      };
      return { ...prev, tutors: nextTutors };
    });
  }

  function handleAddTutor() {
    setPublishSuccess(null);
    setDraft((prev) => {
      if (prev.tutors.length >= 24) return prev;
      return {
        ...prev,
        tutors: [...prev.tutors, createEmptyTutor(prev.tutors.length)],
      };
    });
  }

  function handleRemoveTutor(index: number) {
    setPublishSuccess(null);
    setDraft((prev) => ({
      ...prev,
      tutors: prev.tutors.filter((_, idx) => idx !== index),
    }));
  }

  function handleContactFieldChange(
    field: 'address' | 'whatsapp' | 'instagram',
    value: string,
  ) {
    setPublishSuccess(null);
    setDraft((prev) => ({
      ...prev,
      contact: {
        ...prev.contact,
        [field]: value,
      },
    }));
  }

  function handleNotPublishYet() {
    setConfirmPublish(false);
    setShowPreview(true);
    setPublishSuccess(null);
  }

  function handleDiscardDraft() {
    const cloned = cloneContent(content);
    setDraft(cloned);
    setHighlightsText(cloned.hero.highlights.join('\n'));
    setConfirmPublish(false);
    setLocalError(null);
    setPublishSuccess(null);
  }

  async function handlePublishToDatabase(e: FormEvent) {
    e.preventDefault();
    setLocalError(null);
    setPublishSuccess(null);

    if (!isAdmin) {
      setLocalError('Hanya peran Admin yang dapat memublikasikan perubahan CMS.');
      return;
    }

    if (!strictPayload.hero.title.trim()) {
      setLocalError('Judul Hero wajib diisi sebelum dipublikasikan.');
      return;
    }

    if (payloadSizeBytes > MAX_CMS_PAYLOAD_BYTES) {
      setLocalError('Ukuran data konten melebihi batas 100 KB.');
      return;
    }

    setPublishing(true);
    try {
      await putCmsContentToBackend(strictPayload);
      await refreshContent();
      setConfirmPublish(false);
      setPublishSuccess(
        'Konten berhasil disimpan ke database. Landing Page telah ter-update.',
      );
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Gagal menyimpan konten CMS ke database.',
      );
    } finally {
      setPublishing(false);
    }
  }

  const previewHeroImage = safeImageUrl(draft.hero.imageUrl);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      {/* Header CMS / Edit Konten */}
      <div className="flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              CMS / Edit Konten Landing Page
            </h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Pilih bagian website, edit teks/gambar/banner, periksa preview, lalu publikasikan ke database.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="tabular-nums">
            {(payloadSizeBytes / 1024).toFixed(1)} / 100 KB
          </Badge>
          <Button
            type="button"
            variant="outline"
            size="sm"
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
            onClick={handleDiscardDraft}
            disabled={isBusy}
          >
            <RotateCcw className="size-4" />
            Reset Draf
          </Button>
        </div>
      </div>

      {!isAdmin && (
        <Alert>
          <AlertTitle>Mode Pantau</AlertTitle>
          <AlertDescription>
            Perubahan konten ke database hanya diizinkan untuk akun dengan peran <strong>admin</strong>.
          </AlertDescription>
        </Alert>
      )}

      {(error || localError) && (
        <Alert variant="destructive">
          <AlertTitle>Kesalahan CMS</AlertTitle>
          <AlertDescription>{localError ?? error}</AlertDescription>
        </Alert>
      )}

      {publishSuccess && (
        <Alert>
          <CheckCircle2 className="size-4" />
          <AlertTitle>Landing Page Ter-update</AlertTitle>
          <AlertDescription>{publishSuccess}</AlertDescription>
        </Alert>
      )}

      {/* 1. PILIH BAGIAN WEBSITE */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">1. Pilih Bagian Website</CardTitle>
          <CardDescription>
            Pilih seksi Landing Page yang ingin Anda ubah.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={selectedSection === 'hero' ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleSelectSection('hero')}
          >
            Hero & Banner
          </Button>
          <Button
            type="button"
            variant={selectedSection === 'programs' ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleSelectSection('programs')}
          >
            Program Kelas ({draft.programs.length})
          </Button>
          <Button
            type="button"
            variant={selectedSection === 'tutors' ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleSelectSection('tutors')}
          >
            Pengajar / Laoshi ({draft.tutors.length})
          </Button>
          <Button
            type="button"
            variant={selectedSection === 'contact' ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleSelectSection('contact')}
          >
            Kontak
          </Button>
        </CardContent>
      </Card>

      {/* 2. EDIT TEKS, GAMBAR, BANNER + 3. PREVIEW WEBSITE */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Kolom Editor */}
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <PencilLine className="size-4 text-primary" />
                <CardTitle className="text-base">
                  2. Edit {SECTION_LABELS[selectedSection]}
                </CardTitle>
              </div>
              <CardDescription>
                Perubahan langsung tercermin pada Preview Website di samping.
              </CardDescription>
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
                        onChange={(e) => handleHeroFieldChange('eyebrow', e.target.value)}
                        className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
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
                        onChange={(e) => handleHeroFieldChange('ctaLabel', e.target.value)}
                        className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="cms-hero-title" className="text-xs font-semibold">
                      Judul Utama Hero *
                    </label>
                    <input
                      id="cms-hero-title"
                      type="text"
                      value={draft.hero.title}
                      onChange={(e) => handleHeroFieldChange('title', e.target.value)}
                      className="w-full rounded-lg border bg-background px-3 py-2 text-sm font-semibold"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="cms-hero-subtitle" className="text-xs font-semibold">
                      Subjudul Hero
                    </label>
                    <textarea
                      id="cms-hero-subtitle"
                      rows={3}
                      value={draft.hero.subtitle ?? ''}
                      onChange={(e) => handleHeroFieldChange('subtitle', e.target.value)}
                      className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="space-y-2 rounded-xl border bg-muted/20 p-3">
                    <div className="space-y-1">
                      <label htmlFor="cms-hero-image-file" className="text-xs font-semibold">
                        Upload Foto Hero / Banner (JPG, PNG, WebP — maks. 4 MB)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id="cms-hero-image-file"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          disabled={!isAdmin || isBusy}
                          onChange={(e) => void handleHeroImageFileChange(e)}
                          className="w-full rounded-lg border bg-background px-3 py-2 text-xs file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-primary-foreground"
                        />
                        {uploadingImage && (
                          <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                            <Upload className="size-3.5 animate-pulse" />
                            Mengunggah...
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="cms-hero-image" className="text-xs font-semibold">
                        URL Gambar / Banner (otomatis terisi setelah upload atau isi manual)
                      </label>
                      <input
                        id="cms-hero-image"
                        type="text"
                        placeholder="https://... atau /images/hero.jpg"
                        value={draft.hero.imageUrl ?? ''}
                        onChange={(e) => handleHeroFieldChange('imageUrl', e.target.value)}
                        className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="cms-hero-highlights" className="text-xs font-semibold">
                      Highlight Keunggulan (1 baris = 1 item, maks 5)
                    </label>
                    <textarea
                      id="cms-hero-highlights"
                      rows={4}
                      value={highlightsText}
                      onChange={(e) => handleHighlightsChange(e.target.value)}
                      className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}

              {selectedSection === 'programs' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Daftar Program Kelas ({draft.programs.length}/12)
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddProgram}
                      disabled={draft.programs.length >= 12}
                    >
                      <Plus className="size-4" />
                      Tambah Program
                    </Button>
                  </div>

                  {draft.programs.map((prog, idx) => (
                    <div key={prog.id || `p-${idx}`} className="space-y-3 rounded-xl border p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold">Program #{idx + 1}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveProgram(idx)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="size-4" />
                          Hapus
                        </Button>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <input
                          type="text"
                          placeholder="Nama program *"
                          value={prog.name}
                          onChange={(e) => handleProgramChange(idx, 'name', e.target.value)}
                          className="rounded-lg border bg-background px-3 py-2 text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Tag / badge (opsional)"
                          value={prog.tag ?? ''}
                          onChange={(e) => handleProgramChange(idx, 'tag', e.target.value)}
                          className="rounded-lg border bg-background px-3 py-2 text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Label harga (contoh: Rp 850.000)"
                          value={prog.priceLabel ?? ''}
                          onChange={(e) =>
                            handleProgramChange(idx, 'priceLabel', e.target.value)
                          }
                          className="rounded-lg border bg-background px-3 py-2 text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Catatan harga (contoh: per bulan)"
                          value={prog.priceNote ?? ''}
                          onChange={(e) =>
                            handleProgramChange(idx, 'priceNote', e.target.value)
                          }
                          className="rounded-lg border bg-background px-3 py-2 text-sm"
                        />
                      </div>

                      <textarea
                        rows={2}
                        placeholder="Deskripsi program"
                        value={prog.description ?? ''}
                        onChange={(e) =>
                          handleProgramChange(idx, 'description', e.target.value)
                        }
                        className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                      />

                      <textarea
                        rows={3}
                        placeholder="Fitur program (1 baris = 1 fitur, maks 10)"
                        value={(prog.features ?? []).join('\n')}
                        onChange={(e) => handleProgramFeaturesChange(idx, e.target.value)}
                        className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                      />
                    </div>
                  ))}
                </div>
              )}

              {selectedSection === 'tutors' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Daftar Pengajar / Laoshi ({draft.tutors.length}/24)
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddTutor}
                      disabled={draft.tutors.length >= 24}
                    >
                      <Plus className="size-4" />
                      Tambah Laoshi
                    </Button>
                  </div>

                  {draft.tutors.map((tut, idx) => (
                    <div key={tut.id || `t-${idx}`} className="space-y-3 rounded-xl border p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold">Laoshi #{idx + 1}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveTutor(idx)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="size-4" />
                          Hapus
                        </Button>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <input
                          type="text"
                          placeholder="Nama pengajar *"
                          value={tut.name}
                          onChange={(e) => handleTutorChange(idx, 'name', e.target.value)}
                          className="rounded-lg border bg-background px-3 py-2 text-sm"
                        />
                        <select
                          value={tut.mode}
                          onChange={(e) => handleTutorChange(idx, 'mode', e.target.value)}
                          className="rounded-lg border bg-background px-3 py-2 text-sm"
                        >
                          <option value="online">online</option>
                          <option value="offline">offline</option>
                        </select>
                      </div>

                      <textarea
                        rows={3}
                        placeholder="Kredensial / pengalaman (1 baris = 1 item, maks 6)"
                        value={(tut.credentials ?? []).join('\n')}
                        onChange={(e) => handleTutorCredentialsChange(idx, e.target.value)}
                        className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                      />
                    </div>
                  ))}
                </div>
              )}

              {selectedSection === 'contact' && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label htmlFor="cms-contact-wa" className="text-xs font-semibold">
                      Nomor WhatsApp * (9–15 digit)
                    </label>
                    <input
                      id="cms-contact-wa"
                      type="text"
                      value={draft.contact.whatsapp}
                      onChange={(e) =>
                        handleContactFieldChange('whatsapp', e.target.value)
                      }
                      className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="cms-contact-ig" className="text-xs font-semibold">
                      Instagram (contoh: @haoxing.id atau haoxing.id)
                    </label>
                    <input
                      id="cms-contact-ig"
                      type="text"
                      value={draft.contact.instagram}
                      onChange={(e) =>
                        handleContactFieldChange('instagram', e.target.value)
                      }
                      className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="cms-contact-address" className="text-xs font-semibold">
                      Alamat
                    </label>
                    <textarea
                      id="cms-contact-address"
                      rows={2}
                      value={draft.contact.address}
                      onChange={(e) =>
                        handleContactFieldChange('address', e.target.value)
                      }
                      className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Kolom Preview Website + 4. Publikasikan? */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Eye className="size-4 text-primary" />
                  <CardTitle className="text-base">
                    3. Preview • {SECTION_LABELS[selectedSection]}
                  </CardTitle>
                </div>
                <CardDescription>
                  Menampilkan pratinjau bagian yang sedang dibuka di nomor 1.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowPreview((p) => !p)}
              >
                {showPreview ? 'Sembunyikan' : 'Tampilkan'}
              </Button>
            </CardHeader>

            {showPreview && (
              <CardContent className="space-y-3">
                {selectedSection === 'hero' && (
                  <div className="space-y-3 rounded-2xl border bg-muted/20 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {draft.hero.eyebrow && (
                        <Badge variant="outline">{draft.hero.eyebrow}</Badge>
                      )}
                      {draft.hero.ctaLabel && (
                        <Badge variant="secondary">CTA: {draft.hero.ctaLabel}</Badge>
                      )}
                    </div>
                    <h2 className="text-lg font-bold leading-snug text-primary">
                      {draft.hero.title || 'Judul Hero'}
                    </h2>
                    {draft.hero.subtitle && (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {draft.hero.subtitle}
                      </p>
                    )}
                    {previewHeroImage && (
                      <img
                        src={previewHeroImage}
                        alt={draft.hero.title || 'Preview Banner'}
                        className="h-36 w-full rounded-xl object-cover"
                      />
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
                    {draft.programs.length === 0 ? (
                      <div className="rounded-xl border bg-muted/20 p-4 text-xs text-muted-foreground">
                        Belum ada program kelas pada draf.
                      </div>
                    ) : (
                      draft.programs.map((prog, idx) => (
                        <div
                          key={prog.id || `prev-prog-${idx}`}
                          className="space-y-1.5 rounded-xl border bg-muted/20 p-3.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="font-bold text-primary">
                              {prog.name || `Program #${idx + 1}`}
                            </span>
                            {prog.tag && <Badge variant="secondary">{prog.tag}</Badge>}
                          </div>

                          {(prog.priceLabel || prog.priceNote) && (
                            <div className="font-semibold text-foreground">
                              {prog.priceLabel || '-'}
                              {prog.priceNote ? (
                                <span className="ml-1 font-normal text-muted-foreground">
                                  ({prog.priceNote})
                                </span>
                              ) : null}
                            </div>
                          )}

                          {prog.description && (
                            <p className="leading-relaxed text-muted-foreground">
                              {prog.description}
                            </p>
                          )}

                          {prog.features && prog.features.length > 0 && (
                            <ul className="space-y-0.5 border-t pt-1.5 text-[11px]">
                              {prog.features.map((feat, fIdx) => (
                                <li key={`${feat}-${fIdx}`}>• {feat}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}

                {selectedSection === 'tutors' && (
                  <div className="space-y-2.5">
                    {draft.tutors.length === 0 ? (
                      <div className="rounded-xl border bg-muted/20 p-4 text-xs text-muted-foreground">
                        Belum ada data pengajar pada draf.
                      </div>
                    ) : (
                      draft.tutors.map((tut, idx) => (
                        <div
                          key={tut.id || `prev-tut-${idx}`}
                          className="space-y-1 rounded-xl border bg-muted/20 p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-primary">
                              {tut.name || `Laoshi #${idx + 1}`}
                            </span>
                            <Badge variant="outline">{tut.mode}</Badge>
                          </div>
                          {tut.credentials && tut.credentials.length > 0 && (
                            <ul className="space-y-0.5 text-[11px] text-muted-foreground">
                              {tut.credentials.map((cred, cIdx) => (
                                <li key={`${cred}-${cIdx}`}>• {cred}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}

                {selectedSection === 'contact' && (
                  <div className="space-y-2 rounded-2xl border bg-muted/20 p-4 text-xs">
                    <div>
                      <span className="font-semibold">WhatsApp:</span>{' '}
                      {draft.contact.whatsapp || '-'}
                    </div>
                    <div>
                      <span className="font-semibold">Instagram:</span>{' '}
                      {draft.contact.instagram || '-'}
                    </div>
                    <div>
                      <span className="font-semibold">Alamat:</span>{' '}
                      {draft.contact.address || '-'}
                    </div>
                  </div>
                )}
              </CardContent>
            )}
          </Card>

          {/* 4. Publikasikan? */}
          <Card className="border-primary/40">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">4. Publikasikan?</CardTitle>
              <CardDescription>
                Apakah hasil preview sudah siap disimpan ke database dan meng-update Landing Page?
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {!confirmPublish ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleNotPublishYet}
                  >
                    Tidak (Edit Lagi)
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!isAdmin || isBusy}
                    onClick={() => setConfirmPublish(true)}
                  >
                    <Send className="size-4" />
                    Ya (Lanjut Simpan)
                  </Button>
                </div>
              ) : (
                <form onSubmit={(e) => void handlePublishToDatabase(e)} className="space-y-3">
                  <p className="text-xs font-medium text-primary">
                    Simpan perubahan draf ini ke Database sekarang?
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleNotPublishYet}
                      disabled={isBusy}
                    >
                      Tidak, Kembali Edit
                    </Button>
                    <Button type="submit" size="sm" disabled={isBusy || !isAdmin}>
                      {publishing ? 'Menyimpan ke Database...' : 'Ya, Simpan ke Database'}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AdminCmsPage;