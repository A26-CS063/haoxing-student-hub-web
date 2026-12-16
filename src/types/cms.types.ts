export type CmsTutorMode = 'online' | 'offline';
export type BenefitIconKey = 'users' | 'clock' | 'book';

export interface CmsHeroStat {
  id: string;
  value: string;
  label: string;
}

export interface CmsFloatingBadge {
  title: string;
  subtitle: string;
}

export interface CmsHeroContent {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  highlights: string[];
  imageUrl: string;
  floatingBadge?: CmsFloatingBadge;
  stats?: CmsHeroStat[];
}

export interface CmsBenefitItem {
  id: string;
  icon: BenefitIconKey;
  title: string;
  description: string;
}

export interface CmsProgramItem {
  id?: string;
  name: string;
  description?: string;
  tag?: string;
  priceLabel?: string;
  priceNote?: string;
  imageUrl?: string;
  features: string[];
}

export interface CmsOpportunityBanner {
  badge: string;
  title: string;
  description: string;
  ctaLabel: string;
}

export interface CmsTutorItem {
  id?: string;
  name: string;
  mode: CmsTutorMode;
  photoUrl?: string;
  credentials: string[];
}

export interface CmsTestimonialItem {
  id: string;
  name: string;
  roleOrProgram?: string;
  quote: string;
}

export interface CmsContactContent {
  address?: string;
  whatsapp: string;
  instagram?: string;
}

export interface SiteContent {
  hero: CmsHeroContent;
  benefits?: CmsBenefitItem[];
  programs: CmsProgramItem[];
  opportunity?: CmsOpportunityBanner;
  tutors: CmsTutorItem[];
  testimonials?: CmsTestimonialItem[];
  contact: CmsContactContent;
}

export type SiteContentPayload = SiteContent;

export interface CmsApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: string[];
}
