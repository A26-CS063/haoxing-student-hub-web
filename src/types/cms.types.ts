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
  role?: string;
  mode: CmsTutorMode;
  photoUrl?: string;
  credentials: string[];
}

export interface CmsBrochureItem {
  id: string;
  title: string;
  subtitle?: string;
  imageUrl: string;
  filename?: string;
}

export interface CmsActivityItem {
  id: string;
  title: string;
  caption?: string;
  imageUrl: string;
}

export interface CmsAlumniStoryItem {
  id: string;
  name: string;
  achievement: string;
  quote: string;
  coverImageUrl: string;
  slides: string[];
}

export interface CmsTestimonialItem {
  id: string;
  name: string;
  roleOrProgram?: string;
  quote: string;
  imageUrl?: string;
}

export interface CmsFaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface CmsContactContent {
  address?: string;
  whatsapp: string;
  instagram?: string;
  tiktok?: string;
}

export interface SiteContent {
  hero: CmsHeroContent;
  benefits?: CmsBenefitItem[];
  programs: CmsProgramItem[];
  brochures?: CmsBrochureItem[];
  opportunity?: CmsOpportunityBanner;
  tutors: CmsTutorItem[];
  activities?: CmsActivityItem[];
  alumniStories?: CmsAlumniStoryItem[];
  testimonials?: CmsTestimonialItem[];
  faqs?: CmsFaqItem[];
  contact: CmsContactContent;
}

export type SiteContentPayload = SiteContent;

export interface CmsApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: string[];
}
