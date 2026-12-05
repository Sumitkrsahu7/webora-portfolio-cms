export type ProjectStatus = 'DRAFT' | 'PUBLISHED';

export interface ProjectImage {
  id?: string;
  imageUrl: string;
  altText?: string | null;
  displayOrder?: number;
}

export interface Project {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  fullDescription?: string;
  category?: string;
  thumbnailUrl?: string;
  liveUrl?: string;
  githubUrl?: string;
  startDate?: string;
  completionDate?: string;
  clientName?: string | null;
  roleSummary?: string | null;
  problemStatement?: string | null;
  solutionSummary?: string | null;
  outcomeMetrics?: string | null;
  featured: boolean;
  status: ProjectStatus;
  technologies: string[];
  images?: ProjectImage[];
  createdAt?: string;
  updatedAt?: string;
  version?: number;
}

export interface ProjectPage {
  content: Project[];
  totalElements: number;
  totalPages: number;
  number?: number;
  size?: number;
  first?: boolean;
  last?: boolean;
}

export interface Skill {
  id: string;
  name: string;
  category: string | null;
  proficiency: number | null;
  displayOrder: number;
  published: boolean;
  createdAt?: string;
  updatedAt?: string;
  version?: number;
}

export interface ServiceItem {
  id: string;
  title: string;
  slug?: string;
  shortDescription?: string;
  description: string;
  targetAudience?: string;
  keyFeaturesJson?: string;
  deliverablesJson?: string;
  startingPriceLabel?: string;
  deliveryTimeline?: string;
  ctaLabel?: string;
  overviewDetails?: string;
  icon: string | null;
  displayOrder: number;
  published: boolean;
  createdAt?: string;
  updatedAt?: string;
  version?: number;
}

export interface SiteProfile {
  id?: string;
  name: string;
  headline: string;
  bio: string;
  email: string;
  phone: string;
  location: string;
  avatarUrl: string;
  resumeUrl: string;
  githubUrl: string;
  linkedinUrl: string;
  websiteUrl: string;
  companyTagline?: string;
  companyStory?: string;
  differentiatorsJson?: string;
  whatsappNumber?: string;
  supportEmail?: string;
  businessHours?: string;
  responseSla?: string;
  footerTagline?: string;
  logoUrl?: string;
  updatedAt?: string;
  version?: number;
}

export interface Testimonial {
  id?: string;
  name: string;
  role: string;
  company: string;
  content: string;
  avatarUrl: string;
  mediaType?: 'WRITTEN' | 'VIDEO';
  videoUrl?: string;
  thumbnailUrl?: string;
  projectTitle?: string;
  displayOrder: number;
  published: boolean;
  createdAt?: string;
  updatedAt?: string;
  version?: number;
}

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  inquiryType?: 'GENERAL' | 'QUOTE' | string;
  phone?: string | null;
  companyName?: string | null;
  projectCategory?: string | null;
  selectedPackage?: string | null;
  budgetRange?: string | null;
  targetTimeline?: string | null;
  projectRequirements?: string | null;
  websiteOrReferenceUrl?: string | null;
  preferredContactMethod?: string | null;
  internalNotes?: string | null;
  status: 'NEW' | 'READ' | 'REPLIED';
  createdAt: string;
  updatedAt: string;
  version?: number;
}

export interface InquiryPage {
  content: Inquiry[];
  totalElements: number;
  totalPages: number;
  number?: number;
  size?: number;
  first?: boolean;
  last?: boolean;
}

export interface InquirySummary {
  total: number;
  quotes: number;
  newCount: number;
  readCount: number;
  repliedCount: number;
}

export interface AdminProfile {
  email: string;
  role: string;
}

export interface Administrator {
  id: string;
  email: string;
  role: string;
  enabled: boolean;
  createdAt: string;
}
