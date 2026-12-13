import type { SiteConfig } from './types'

const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : ({} as Record<string, string | undefined>)

const rawWebsiteUrl = (env.VITE_SITE_URL || env.VITE_BRAND_WEBSITE_URL || 'https://velanture.com')
  .trim()
  .replace(/\/+$/, '')
const resolvedWebsiteUrl =
  /^https:\/\//i.test(rawWebsiteUrl) && !/(onrender\.com|pages\.dev)/i.test(rawWebsiteUrl)
    ? rawWebsiteUrl
    : 'https://velanture.com'

export const SITE_CONFIG: SiteConfig = {
  companyName: (env.VITE_BRAND_NAME || 'Velanture').trim(),
  shortName: (env.VITE_BRAND_SHORT_NAME || env.VITE_BRAND_NAME || 'Velanture').trim(),
  tagline: (env.VITE_BRAND_TAGLINE || 'Digital experiences, thoughtfully built.').trim(),
  description: (
    env.VITE_BRAND_DESCRIPTION ||
    'Velanture is a software development and digital solutions company building responsive business websites, e-commerce platforms, custom web applications, and reliable ongoing maintenance.'
  ).trim(),
  websiteUrl: resolvedWebsiteUrl,
  logoUrl: (env.VITE_BRAND_LOGO_URL || '').trim(),
  faviconPath: '/favicon.svg',
  contactEmail: (env.VITE_CONTACT_EMAIL || env.VITE_BRAND_EMAIL || 'velanture@gmail.com').trim(),
  // Digits only including country code (no +, spaces, brackets, or hyphens).
  whatsappNumber: (env.VITE_WHATSAPP_NUMBER || env.VITE_BRAND_WHATSAPP || '918921787873').replace(/\D/g, ''),
  whatsappDisplay: '89217 87873',
  secondaryPhone: '7631699493',
  secondaryPhoneHref: 'tel:+917631699493',
  defaultWhatsAppMessage: 'Hi Velanture, I would like to know more about your services.',
  defaultEmailSubject: 'Project Enquiry — Velanture',
  defaultEmailBody: [
    'Hi Velanture Team,',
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
  copyrightHolder: (env.VITE_BRAND_COPYRIGHT_HOLDER || 'Velanture').trim(),
}
