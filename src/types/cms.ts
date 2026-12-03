export interface HeroStatItem {
  id: string;
  value: string;
  label: string;
}

export interface HeroBadgeContent {
  title: string;
  subtitle: string;
}

export type BenefitIconKey = "users" | "clock" | "book";

export interface BenefitItem {
  id: string;
  icon: BenefitIconKey;
  title: string;
  description: string;
}

export interface ProgramItem {
  id: string;
  name: string;
  tag?: string;
  description?: string;
  imageUrl?: string;
  features: string[];
  priceLabel?: string;
  priceNote?: string;
}

export interface OpportunityBannerContent {
  badge: string;
  title: string;
  description: string;
  ctaLabel: string;
}

export interface TutorItem {
  id: string;
  name: string;
  mode: "online" | "offline";
  photoUrl?: string;
  credentials: string[];
}

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  quote: string;
  avatarUrl?: string;
}

export interface SiteContent {
  hero: {
    eyebrow?: string;
    title: string;
    subtitle?: string;
    ctaLabel?: string;
    highlights: string[];
    imageUrl?: string;
    stats?: HeroStatItem[];
    floatingBadge?: HeroBadgeContent;
  };
  benefits?: BenefitItem[];
  programs: ProgramItem[];
  opportunity?: OpportunityBannerContent;
  tutors: TutorItem[];
  testimonials?: TestimonialItem[];
  contact: {
    address?: string;
    whatsapp?: string;
    instagram?: string;
  };
}