import type { SiteConfig } from './types'

const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : ({} as Record<string, string | undefined>)

export const SITE_CONFIG: SiteConfig = {
  companyName: (env.VITE_BRAND_NAME || 'Velanure').trim(),
  shortName: (env.VITE_BRAND_SHORT_NAME || env.VITE_BRAND_NAME || 'Velanure').trim(),
  tagline: (env.VITE_BRAND_TAGLINE || 'Digital experiences, thoughtfully built.').trim(),
  description: (
    env.VITE_BRAND_DESCRIPTION ||
    'Velanure is a software development and digital solutions company building responsive business websites, e-commerce platforms, custom web applications, and reliable ongoing maintenance.'
  ).trim(),
  websiteUrl: (env.VITE_SITE_URL || env.VITE_BRAND_WEBSITE_URL || 'https://velanure.pages.dev').trim().replace(/\/+$/, ''),
  logoUrl: (env.VITE_BRAND_LOGO_URL || '').trim(),
  faviconPath: '/favicon.svg',
  contactEmail: (env.VITE_CONTACT_EMAIL || env.VITE_BRAND_EMAIL || 'hello@velanure.com').trim(),
  // Digits only including country code (no +, spaces, brackets, or hyphens).
  // Update this single value before deploying to production.
  whatsappNumber: (env.VITE_WHATSAPP_NUMBER || env.VITE_BRAND_WHATSAPP || '910000000000').replace(/\D/g, ''),
  defaultWhatsAppMessage: 'Hi Velanure, I would like to know more about your services.',
  defaultEmailSubject: 'Project Enquiry — Velanure',
  defaultEmailBody: [
    'Hi Velanure Team,',
    '',
    'I would like to discuss a project with your team.',
    '',
    'Please let me know how we can connect.',
    '',
    'Regards,',
  ].join('\n'),
  businessHours: 'Mon – Sat · 10:00 AM – 7:00 PM IST',
  responseSla: 'Direct WhatsApp & email response within 1 business day',
  location: (env.VITE_BRAND_LOCATION || 'India · Serving Clients Globally').trim(),
  socialLinks: {
    github: '',
    linkedin: '',
    website: '',
  },
  navigation: [
    { label: 'Home', path: '/' },
    { label: 'Services', path: '/services' },
    { label: 'Our Work', path: '/our-work' },
    { label: 'About Us', path: '/about' },
    { label: 'Pricing', path: '/pricing' },
    { label: 'Contact', path: '/contact' },
  ],
  footerTagline: 'Digital experiences, thoughtfully built.',
  copyrightHolder: (env.VITE_BRAND_COPYRIGHT_HOLDER || 'Velanure').trim(),
}
