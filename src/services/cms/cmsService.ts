import { API_V1_BASE, apiDelete, apiGet, apiPut } from '@/lib/api/axiosClient';
import {
  STATIC_ACTIVITIES,
  STATIC_ALUMNI_STORIES,
  STATIC_BROCHURES,
  STATIC_TESTIMONIALS,
  STATIC_TUTORS,
} from '@/lib/cms/staticShowcaseData';
import { SESSION_KEY } from '@/services/auth/sessionStore';
import type { SiteContent } from '@/types/cms.types';

export type CmsUploadSection =
  | 'hero'
  | 'programs'
  | 'brochures'
  | 'tutors'
  | 'activities'
  | 'alumniStories'
  | 'testimonials'
  | 'general';

export interface CmsImageUploadResult {
  imageUrl: string;
  url: string;
  publicId?: string;
}

export const DEFAULT_CMS_CONTENT: SiteContent = {
  hero: {
    eyebrow: 'Haoxing Mandarin Center',
    title: 'Belajar Bahasa Mandarin Terstruktur & Praktis',
    subtitle: 'Program kelas interaktif untuk kebutuhan akademik, HSK, dan komunikasi sehari-hari.',
    ctaLabel: 'Daftar Sekarang',
    highlights: ['Kelas Online & Offline', 'Kurikulum Terarah', 'Evaluasi Berkala'],
    imageUrl: '',
    floatingBadge: {
      title: 'HSK & Percakapan',
      subtitle: 'Bimbingan Laoshi',
    },
    stats: [],
  },
  benefits: [],
  programs: [],
  brochures: STATIC_BROCHURES.map((item) => ({
    id: item.id,
    title: item.title,
    subtitle: item.subtitle,
    imageUrl: item.image,
    filename: item.filename,
  })),
  opportunity: {
    badge: 'Peluang Belajar',
    title: 'Mulai Perjalanan Bahasa Mandarin Anda',
    description: 'Konsultasikan level dan kebutuhan belajar bersama tim pengajar.',
    ctaLabel: 'Hubungi Kami',
  },
  tutors: STATIC_TUTORS.map((tutor) => ({
    id: tutor.id,
    name: tutor.name,
    role: tutor.role,
    mode: tutor.mode,
    photoUrl: tutor.photo,
    credentials: [...tutor.credentials],
  })),
  activities: STATIC_ACTIVITIES.map((item) => ({
    id: item.id,
    title: item.title,
    caption: item.caption,
    imageUrl: item.image,
  })),
  alumniStories: STATIC_ALUMNI_STORIES.map((story) => ({
    id: story.id,
    name: story.name,
    achievement: story.achievement,
    quote: story.quote,
    coverImageUrl: story.coverImage,
    slides: [...story.slides],
  })),
  testimonials: STATIC_TESTIMONIALS.map((item) => ({
    id: item.id,
    name: item.name,
    roleOrProgram: item.program,
    quote: item.quote,
    imageUrl: item.image,
  })),
  faqs: [],
  contact: {
    address: 'Jl. Anyelir No.8, Mangunrejo, Tulungrejo, Kec. Pare, Kabupaten Kediri, Jawa Timur 64195',
    whatsapp: '+62 857-8822-4741',
    instagram: '@haoxingmandarin.center',
    tiktok: '@haoxingmandarin.center',
  },
};

function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY) ?? window.localStorage.getItem('hsh.session');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { accessToken?: string };
    return parsed.accessToken?.trim() || null;
  } catch {
    return null;
  }
}

export async function uploadCmsImage(file: File, section: CmsUploadSection = 'general'): Promise<CmsImageUploadResult> {
  const token = getAccessToken();
  if (!token) {
    throw new Error('Sesi login tidak ditemukan. Silakan login ulang.');
  }

  const formData = new FormData();
  formData.append('section', section);
  formData.append('image', file);

  const response = await fetch(`${API_V1_BASE}/cms/image`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const json = (await response.json().catch(() => ({}))) as {
    success?: boolean;
    message?: string;
    imageUrl?: string;
    url?: string;
    data?: {
      imageUrl?: string;
      url?: string;
      publicId?: string;
    };
  };

  if (!response.ok || json.success === false) {
    throw new Error(json.message || `Gagal mengunggah gambar (HTTP ${response.status})`);
  }

  const imageUrl = json.data?.imageUrl ?? json.data?.url ?? json.imageUrl ?? json.url ?? '';
  if (!imageUrl) {
    throw new Error('Server mengunggah gambar tetapi tidak mengembalikan URL gambar.');
  }

  return {
    imageUrl,
    url: json.data?.url ?? imageUrl,
    publicId: json.data?.publicId,
  };
}

export async function deleteCmsImage(payload: { publicId?: string; imageUrl?: string }): Promise<void> {
  await apiDelete('/cms/image', { data: payload });
}

function toBackendPayload(raw: SiteContent) {
  return {
    hero: {
      eyebrow: (raw.hero?.eyebrow ?? '').trim().slice(0, 80),
      title: (raw.hero?.title ?? '').trim().slice(0, 80),
      subtitle: (raw.hero?.subtitle ?? '').trim().slice(0, 400),
      ctaLabel: (raw.hero?.ctaLabel ?? '').trim().slice(0, 40),
      highlights: (raw.hero?.highlights ?? [])
        .map((item) => item.trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 5),
      imageUrl: (raw.hero?.imageUrl ?? '').trim().slice(0, 2048),
    },
    brochures: (raw.brochures ?? []).slice(0, 12).map((brochure, index) => ({
      id: (brochure.id ?? '').trim() || `brosur-${index + 1}`,
      title: (brochure.title ?? '').trim().slice(0, 100),
      subtitle: (brochure.subtitle ?? '').trim().slice(0, 250),
      imageUrl: (brochure.imageUrl ?? '').trim().slice(0, 2048),
      filename: (brochure.filename ?? '').trim().slice(0, 120),
    })),
    tutors: (raw.tutors ?? []).slice(0, 24).map((tutor) => ({
      ...(tutor.id?.trim() ? { id: tutor.id.trim().slice(0, 80) } : {}),
      name: (tutor.name ?? '').trim().slice(0, 80),
      role: (tutor.role ?? '').trim().slice(0, 120),
      mode: tutor.mode === 'offline' ? ('offline' as const) : ('online' as const),
      photoUrl: (tutor.photoUrl ?? '').trim().slice(0, 2048),
      credentials: (tutor.credentials ?? [])
        .map((cred) => cred.trim().slice(0, 120))
        .filter(Boolean)
        .slice(0, 6),
    })),
    activities: (raw.activities ?? []).slice(0, 24).map((activity, index) => ({
      id: (activity.id ?? '').trim() || `kegiatan-${index + 1}`,
      title: (activity.title ?? '').trim().slice(0, 100),
      caption: (activity.caption ?? '').trim().slice(0, 250),
      imageUrl: (activity.imageUrl ?? '').trim().slice(0, 2048),
    })),
    alumniStories: (raw.alumniStories ?? []).slice(0, 12).map((story, index) => ({
      id: (story.id ?? '').trim() || `alumni-${index + 1}`,
      name: (story.name ?? '').trim().slice(0, 80),
      achievement: (story.achievement ?? '').trim().slice(0, 120),
      quote: (story.quote ?? '').trim().slice(0, 400),
      coverImageUrl: (story.coverImageUrl ?? '').trim().slice(0, 2048),
      slides: (story.slides ?? [])
        .map((slide) => slide.trim().slice(0, 2048))
        .filter(Boolean)
        .slice(0, 12),
    })),
    testimonials: (raw.testimonials ?? []).slice(0, 24).map((item, index) => ({
      id: (item.id ?? '').trim() || `testimoni-${index + 1}`,
      name: (item.name ?? '').trim().slice(0, 80),
      roleOrProgram: (item.roleOrProgram ?? '').trim().slice(0, 100),
      quote: (item.quote ?? '').trim().slice(0, 400),
      imageUrl: (item.imageUrl ?? '').trim().slice(0, 2048),
    })),
    faqs: (raw.faqs ?? []).slice(0, 20).map((faq, index) => ({
      id: (faq.id ?? '').trim() || `faq-${index + 1}`,
      question: (faq.question ?? '').trim().slice(0, 200),
      answer: (faq.answer ?? '').trim().slice(0, 1000),
    })),
    contact: {
      address: (raw.contact?.address ?? '').trim().slice(0, 300),
      whatsapp: (raw.contact?.whatsapp ?? '').trim().slice(0, 30),
      instagram: (raw.contact?.instagram ?? '').trim(),
      tiktok: (raw.contact?.tiktok ?? '').trim().slice(0, 40),
    },
  };
}

function mergeWithDefaults(remote: Partial<SiteContent> | null | undefined): SiteContent {
  if (!remote) return DEFAULT_CMS_CONTENT;
  return {
    ...DEFAULT_CMS_CONTENT,
    ...remote,
    hero: {
      ...DEFAULT_CMS_CONTENT.hero,
      ...(remote.hero ?? {}),
      highlights: Array.isArray(remote.hero?.highlights) ? remote.hero.highlights : DEFAULT_CMS_CONTENT.hero.highlights,
    },
    programs: Array.isArray(remote.programs) ? remote.programs : DEFAULT_CMS_CONTENT.programs,
    brochures:
      Array.isArray(remote.brochures) && remote.brochures.length > 0 ? remote.brochures : DEFAULT_CMS_CONTENT.brochures,
    tutors: Array.isArray(remote.tutors) && remote.tutors.length > 0 ? remote.tutors : DEFAULT_CMS_CONTENT.tutors,
    activities:
      Array.isArray(remote.activities) && remote.activities.length > 0
        ? remote.activities
        : DEFAULT_CMS_CONTENT.activities,
    alumniStories:
      Array.isArray(remote.alumniStories) && remote.alumniStories.length > 0
        ? remote.alumniStories
        : DEFAULT_CMS_CONTENT.alumniStories,
    testimonials:
      Array.isArray(remote.testimonials) && remote.testimonials.length > 0
        ? remote.testimonials
        : DEFAULT_CMS_CONTENT.testimonials,
    faqs: Array.isArray(remote.faqs) ? remote.faqs : DEFAULT_CMS_CONTENT.faqs,
    contact: {
      ...DEFAULT_CMS_CONTENT.contact,
      ...(remote.contact ?? {}),
    },
  };
}

export async function fetchSiteContent(): Promise<SiteContent> {
  const remote = await apiGet<SiteContent | null>('/cms/content', {
    params: { _t: Date.now() },
  });
  return mergeWithDefaults(remote);
}

export async function saveSiteContent(content: SiteContent): Promise<SiteContent> {
  const backendPayload = toBackendPayload(content);
  const saved = await apiPut<Partial<SiteContent>>('/cms/content', backendPayload);

  return mergeWithDefaults({
    ...content,
    ...saved,
    hero: {
      ...content.hero,
      ...(saved?.hero ?? {}),
    },
    contact: {
      ...content.contact,
      ...(saved?.contact ?? {}),
    },
  });
}

export const cmsService = {
  getContent: fetchSiteContent,
  putContent: saveSiteContent,
  uploadImage: uploadCmsImage,
  deleteImage: deleteCmsImage,
};
