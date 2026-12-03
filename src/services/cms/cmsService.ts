import type { SiteContent } from "@/types/cms";

const STORAGE_KEY = "haoxing_cms_site_content_v1";

export const DEFAULT_CMS_CONTENT: SiteContent = {
  hero: {
    eyebrow: "",
    title: "",
    subtitle: "",
    ctaLabel: "",
    highlights: [],
    imageUrl: "",
    stats: [],
    floatingBadge: { title: "", subtitle: "" },
  },
  benefits: [],
  programs: [],
  opportunity: {
    badge: "",
    title: "",
    description: "",
    ctaLabel: "",
  },
  tutors: [],
  testimonials: [],
  contact: {
    address: "",
    whatsapp: "",
    instagram: "",
  },
};

export async function getContent(): Promise<SiteContent> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CMS_CONTENT;
    return JSON.parse(raw) as SiteContent;
  } catch {
    return DEFAULT_CMS_CONTENT;
  }
}

export async function fetchSiteContent(): Promise<SiteContent> {
  return getContent();
}

export async function saveSiteContent(payload: SiteContent): Promise<SiteContent> {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  return payload;
}