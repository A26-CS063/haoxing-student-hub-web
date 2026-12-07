import type { CmsApiEnvelope, SiteContent } from "@/types/cms.types";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? "https://haoxing-core-api.vercel.app"
)
  .trim()
  .replace(/\/+$/, "");

export const DEFAULT_CMS_CONTENT: SiteContent = {
  hero: {
    eyebrow: "Haoxing Mandarin Center",
    title: "Belajar Bahasa Mandarin Terstruktur & Praktis",
    subtitle:
      "Program kelas interaktif untuk kebutuhan akademik, HSK, dan komunikasi sehari-hari.",
    ctaLabel: "Daftar Sekarang",
    highlights: ["Kelas Online & Offline", "Kurikulum Terarah", "Evaluasi Berkala"],
    imageUrl: "",
    floatingBadge: {
      title: "HSK & Percakapan",
      subtitle: "Bimbingan Laoshi",
    },
    stats: [],
  },
  benefits: [],
  programs: [],
  opportunity: {
    badge: "Peluang Belajar",
    title: "Mulai Perjalanan Bahasa Mandarin Anda",
    description: "Konsultasikan level dan kebutuhan belajar bersama tim pengajar.",
    ctaLabel: "Hubungi Kami",
  },
  tutors: [],
  testimonials: [],
  contact: {
    address: "",
    whatsapp: "628000000000",
    instagram: "",
  },
};

function getAccessToken(): string | null {
  try {
    const raw = localStorage.getItem("hsh.session");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { accessToken?: string };
    return parsed.accessToken ?? null;
  } catch {
    return null;
  }
}

/**
 * Menyaring payload agar hanya berisi field yang diterima oleh siteContentSchema (.strict())
 * di backend, sekaligus merapikan batas panjang karakter dan jumlah item array.
 */
function toBackendPayload(raw: SiteContent) {
  return {
    hero: {
      eyebrow: (raw.hero?.eyebrow ?? "").trim().slice(0, 80),
      title: (raw.hero?.title ?? "").trim().slice(0, 80),
      subtitle: (raw.hero?.subtitle ?? "").trim().slice(0, 400),
      ctaLabel: (raw.hero?.ctaLabel ?? "").trim().slice(0, 40),
      highlights: (raw.hero?.highlights ?? [])
        .map((item) => item.trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 5),
      imageUrl: (raw.hero?.imageUrl ?? "").trim().slice(0, 2048),
    },
    programs: (raw.programs ?? []).slice(0, 12).map((prog) => ({
      ...(prog.id?.trim() ? { id: prog.id.trim().slice(0, 80) } : {}),
      name: (prog.name ?? "").trim().slice(0, 80),
      description: (prog.description ?? "").trim().slice(0, 300),
      tag: (prog.tag ?? "").trim().slice(0, 30),
      priceLabel: (prog.priceLabel ?? "").trim().slice(0, 40),
      priceNote: (prog.priceNote ?? "").trim().slice(0, 80),
      features: (prog.features ?? [])
        .map((feat) => feat.trim().slice(0, 120))
        .filter(Boolean)
        .slice(0, 10),
    })),
    tutors: (raw.tutors ?? []).slice(0, 24).map((tutor) => ({
      ...(tutor.id?.trim() ? { id: tutor.id.trim().slice(0, 80) } : {}),
      name: (tutor.name ?? "").trim().slice(0, 80),
      mode: tutor.mode === "offline" ? ("offline" as const) : ("online" as const),
      credentials: (tutor.credentials ?? [])
        .map((cred) => cred.trim().slice(0, 120))
        .filter(Boolean)
        .slice(0, 6),
    })),
    contact: {
      address: (raw.contact?.address ?? "").trim().slice(0, 300),
      whatsapp: (raw.contact?.whatsapp ?? "").trim().slice(0, 30),
      instagram: (raw.contact?.instagram ?? "").trim(),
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
      highlights: Array.isArray(remote.hero?.highlights)
        ? remote.hero.highlights
        : DEFAULT_CMS_CONTENT.hero.highlights,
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
  const response = await fetch(`${API_BASE_URL}/api/v1/cms/content`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });

  const payload = (await response.json().catch(() => null)) as
    | CmsApiEnvelope<SiteContent | null>
    | null;

  if (!response.ok || !payload?.success) {
    throw new Error(
      payload?.message || `Gagal memuat konten CMS (HTTP ${response.status})`,
    );
  }

  return mergeWithDefaults(payload.data);
}

export async function saveSiteContent(content: SiteContent): Promise<SiteContent> {
  const backendPayload = toBackendPayload(content);
  const token = getAccessToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/v1/cms/content`, {
    method: "PUT",
    headers,
    body: JSON.stringify(backendPayload),
  });

  const payload = (await response.json().catch(() => null)) as
    | CmsApiEnvelope<Partial<SiteContent>>
    | null;

  if (!response.ok || !payload?.success) {
    const firstErr = Array.isArray(payload?.errors) && payload.errors[0];
    throw new Error(
      firstErr
        ? `${payload?.message || "Validasi gagal"}: ${firstErr}`
        : payload?.message || `Gagal menyimpan konten CMS (HTTP ${response.status})`,
    );
  }

  // Pertahankan field tambahan lokal (seperti stats/benefits/opportunity/testimonials)
  // lalu gabungkan dengan hasil tersimpan dari backend.
  return mergeWithDefaults({
    ...content,
    ...payload.data,
    hero: {
      ...content.hero,
      ...(payload.data?.hero ?? {}),
    },
    contact: {
      ...content.contact,
      ...(payload.data?.contact ?? {}),
    },
  });
}

export const cmsService = {
  getContent: fetchSiteContent,
  putContent: saveSiteContent,
};