export interface SocialLinks {
  github?: string
  linkedin?: string
  website?: string
}

export interface NavItem {
  label: string
  path: string
}

export interface SiteConfig {
  companyName: string
  shortName: string
  tagline: string
  description: string
  websiteUrl: string
  logoUrl: string
  faviconPath: string
  contactEmail: string
  whatsappNumber: string
  whatsappDisplay: string
  secondaryPhone: string
  secondaryPhoneHref: string
  defaultWhatsAppMessage: string
  defaultEmailSubject: string
  defaultEmailBody: string
  businessHours: string
  responseSla: string
  location: string
  socialLinks: SocialLinks
  navigation: NavItem[]
  footerTagline: string
  copyrightHolder: string
}

export interface DifferentiatorPillar {
  code: string
  title: string
  description: string
}

export interface CompanyInfo {
  headline: string
  shortDescription: string
  story: string
  mission: string
  vision?: string
  positioning: string
  values: string[]
  pillars: DifferentiatorPillar[]
}

export interface TeamMember {
  id: string
  name: string
  designation: string
  shortBio: string
  fullBio?: string
  image?: string
  socialLinks?: SocialLinks
  displayOrder: number
  published: boolean
}

export interface ServiceEducationProfile {
  customerHeadline: string
  plainExplanation: string
  whyNeeded: string[]
  businessBenefits: string[]
  typicalDeliverables: string[]
  clientInputs: string[]
  scopeConsiderations: string[]
  faqs: Array<{ question: string; answer: string }>
}

export interface ServiceItem {
  id: string
  slug: string
  title: string
  shortDescription: string
  fullDescription: string
  targetAudience?: string
  icon: string
  coverImage?: string
  features: string[]
  benefits: string[]
  deliverables: string[]
  technologies: string[]
  process?: string[]
  startingPriceLabel?: string
  deliveryTimeline?: string
  overviewDetails?: string
  education?: ServiceEducationProfile
  displayOrder: number
  published: boolean
  seoTitle: string
  seoDescription: string
}

export interface ProjectImage {
  id: string
  imageUrl: string
  altText?: string
  displayOrder: number
}

export interface Project {
  id: string
  slug: string
  projectName: string
  category?: string
  shortDescription: string
  detailedDescription?: string
  coverImage?: string
  gallery: ProjectImage[]
  technologies: string[]
  projectType?: string
  clientName?: string
  roleSummary?: string
  problemStatement?: string
  solutionSummary?: string
  outcomeMetrics?: string
  externalUrl?: string
  githubUrl?: string
  featured: boolean
  displayOrder: number
  published: boolean
  seoTitle: string
  seoDescription: string
}

export interface Testimonial {
  id: string
  name: string
  role?: string
  company?: string
  projectTitle?: string
  content?: string
  avatarUrl?: string
  mediaType: 'WRITTEN' | 'VIDEO'
  videoUrl?: string
  thumbnailUrl?: string
  displayOrder: number
  published: boolean
}

export interface PricingPackage {
  id: string
  name: string
  slug: string
  categoryLabel?: string
  priceLabel: string
  currency: string
  billingNote?: string
  idealFor?: string
  features: string[]
  exclusions?: string
  deliveryInfo?: string
  hostingInfo?: string
  supportPeriodLabel?: string
  highlighted: boolean
  ctaLabel?: string
  displayOrder: number
  published: boolean
}

export interface ServicePolicy {
  id: string
  title: string
  policyType: 'SEPARATE_COSTS' | 'SUPPORT_INCLUDED' | 'SUPPORT_EXCLUDED' | 'GENERAL'
  summary: string
  bulletPoints: string[]
  displayOrder: number
  published: boolean
}

export interface ProcessStep {
  id: string
  stepNumber: number
  title: string
  description: string
  deliverableHint?: string
  published: boolean
}

export interface FaqItem {
  id: string
  question: string
  answer: string
  category: string
  displayOrder: number
  published: boolean
}

export interface CompanyMilestone {
  id: string
  title: string
  organization: string
  period: string
  summary: string
  technologies: string[]
  displayOrder: number
  published: boolean
}

export interface CapabilitySkill {
  id: string
  name: string
  category: string
  proficiency?: number
  displayOrder: number
  published: boolean
}
