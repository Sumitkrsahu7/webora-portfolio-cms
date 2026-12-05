/**
 * Centralized Brand Configuration (Single Source of Truth for the Public Frontend).
 * Override via VITE_BRAND_* environment variables in .env or hosting settings (Vercel).
 * CMS-managed content (services, projects, pricing, team, FAQs, testimonials) remains in the Admin CMS.
 */
export const BRAND = {
  name: (import.meta.env.VITE_BRAND_NAME || 'VELANTURE').trim(),
  shortName: (import.meta.env.VITE_BRAND_SHORT_NAME || import.meta.env.VITE_BRAND_NAME || 'VELANTURE').trim(),
  tagline: (
    import.meta.env.VITE_BRAND_TAGLINE ||
    'A Collaborative Digital Solutions Team'
  ).trim(),
  description: (
    import.meta.env.VITE_BRAND_DESCRIPTION ||
    'A collaborative software development team building responsive business websites, e-commerce platforms, custom web applications, and reliable ongoing maintenance.'
  ).trim(),
  websiteUrl: (import.meta.env.VITE_BRAND_WEBSITE_URL || '').trim(),
  logoUrl: (import.meta.env.VITE_BRAND_LOGO_URL || '').trim(),
  email: (import.meta.env.VITE_BRAND_EMAIL || 'velanture@gmail.com').trim(),
  phone: (import.meta.env.VITE_BRAND_PHONE || '').trim(),
  whatsapp: (import.meta.env.VITE_BRAND_WHATSAPP || '').trim(),
  location: (import.meta.env.VITE_BRAND_LOCATION || '').trim(),
  copyrightHolder: (
    import.meta.env.VITE_BRAND_COPYRIGHT_HOLDER ||
    import.meta.env.VITE_BRAND_NAME ||
    'VELANTURE'
  ).trim(),
} as const
