import { apiGet, apiPut } from '@/lib/api/axiosClient';
import type { SiteContent } from '@/types/cms.types';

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
  opportunity: {
    badge: 'Peluang Belajar',
    title: 'Mulai Perjalanan Bahasa Mandarin Anda',
    description: 'Konsultasikan level dan kebutuhan belajar bersama tim pengajar.',
    ctaLabel: 'Hubungi Kami',
  },
  tutors: [],
  testimonials: [],
  contact: {
    address: '',
    whatsapp: '+62 857-8822-4741',
    instagram: '',
  },
};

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
    programs: (raw.programs ?? []).slice(0, 12).map((prog) => ({
      ...(prog.id?.trim()
        ? {
            id: prog.id.trim().slice(0, 80),
          }
        : {}),
      name: (prog.name ?? '').trim().slice(0, 80),
      description: (prog.description ?? '').trim().slice(0, 300),
      tag: (prog.tag ?? '').trim().slice(0, 30),
      priceLabel: (prog.priceLabel ?? '').trim().slice(0, 40),
      priceNote: (prog.priceNote ?? '').trim().slice(0, 80),
      features: (prog.features ?? [])
        .map((feat) => feat.trim().slice(0, 120))
        .filter(Boolean)
        .slice(0, 10),
    })),
    tutors: (raw.tutors ?? []).slice(0, 24).map((tutor) => ({
      ...(tutor.id?.trim()
        ? {
            id: tutor.id.trim().slice(0, 80),
          }
        : {}),
      name: (tutor.name ?? '').trim().slice(0, 80),
      mode: tutor.mode === 'offline' ? ('offline' as const) : ('online' as const),
      credentials: (tutor.credentials ?? [])
        .map((cred) => cred.trim().slice(0, 120))
        .filter(Boolean)
        .slice(0, 6),
    })),
    contact: {
      address: (raw.contact?.address ?? '').trim().slice(0, 300),
      whatsapp: (raw.contact?.whatsapp ?? '').trim().slice(0, 30),
      instagram: (raw.contact?.instagram ?? '').trim(),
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
    tutors: Array.isArray(remote.tutors) ? remote.tutors : DEFAULT_CMS_CONTENT.tutors,
    contact: {
      ...DEFAULT_CMS_CONTENT.contact,
      ...(remote.contact ?? {}),
    },
  };
}

export async function fetchSiteContent(): Promise<SiteContent> {
  const remote = await apiGet<SiteContent | null>('/cms/content');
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
};
