import { SITE_CONFIG } from '../content/site-config'

export const BRAND = {
  name: SITE_CONFIG.companyName,
  shortName: SITE_CONFIG.shortName,
  tagline: SITE_CONFIG.tagline,
  description: SITE_CONFIG.description,
  websiteUrl: SITE_CONFIG.websiteUrl,
  logoUrl: SITE_CONFIG.logoUrl,
  email: SITE_CONFIG.contactEmail,
  phone: '',
  whatsapp: SITE_CONFIG.whatsappNumber,
  location: SITE_CONFIG.location,
  copyrightHolder: SITE_CONFIG.copyrightHolder,
} as const
