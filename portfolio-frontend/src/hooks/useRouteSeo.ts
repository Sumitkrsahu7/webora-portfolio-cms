import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { BRAND } from '../config/brand'
import { SITE_CONFIG, getProjectBySlug, getPublishedFaqs, getServiceBySlug } from '../content'

export interface RouteSeoMeta {
  title: string
  description: string
  robots?: string
}

const ROUTE_SEO: Array<{ match: (path: string) => boolean; meta: RouteSeoMeta }> = [
  {
    match: (p) => p === '/',
    meta: {
      title: `${BRAND.name} — Website Development, E-Commerce & Custom Web Apps`,
      description: BRAND.description,
    },
  },
  {
    match: (p) => p === '/about',
    meta: {
      title: `About Our Team — ${BRAND.name}`,
      description: `Meet the ${BRAND.name} team and learn how we collaborate to deliver maintainable websites, custom software, and dependable client support.`,
    },
  },
  {
    match: (p) => p === '/services',
    meta: {
      title: `Our Services — ${BRAND.name}`,
      description: `Explore ${BRAND.name} services including business websites, e-commerce development, custom web applications, UI/UX design, and maintenance.`,
    },
  },
  {
    match: (p) => p === '/our-work' || p === '/projects',
    meta: {
      title: `Our Work & Client Results — ${BRAND.name}`,
      description: `Browse client websites, web application case studies, written reviews, and client video stories built by the ${BRAND.name} team.`,
    },
  },
  {
    match: (p) => p === '/reviews' || p === '/testimonials',
    meta: {
      title: `Client Reviews — ${BRAND.name}`,
      description: `Read verified client reviews and testimonials or share your experience working with ${BRAND.name}.`,
    },
  },
  {
    match: (p) => p === '/pricing',
    meta: {
      title: `Pricing & 45-Day Support Policy — ${BRAND.name}`,
      description: `Transparent INR website pricing from ₹4,000, clear domain and hosting ownership, and 45 days of post-deploy support included with every ${BRAND.name} build.`,
    },
  },
  {
    match: (p) => p === '/request-quote',
    meta: {
      title: `Project Scope & Direct Contact — ${BRAND.name}`,
      description: `Outline your project requirements, package preference, budget range, and timeline to message the ${BRAND.name} team directly on WhatsApp or email.`,
    },
  },
  {
    match: (p) => p === '/faq',
    meta: {
      title: `Frequently Asked Questions — ${BRAND.name}`,
      description: `Answers to common questions on ${BRAND.name} website pricing, timelines, domain/hosting separation, and 45-day post-launch support.`,
    },
  },
  {
    match: (p) => p === '/experience' || p === '/careers',
    meta: {
      title: `Team Background & Milestones — ${BRAND.name}`,
      description: `Explore the engineering background, delivered milestones, and technical depth behind ${BRAND.name}.`,
    },
  },
  {
    match: (p) => p === '/skills',
    meta: {
      title: `Technical Capabilities — ${BRAND.name}`,
      description: `Explore the frontend, backend, database, and cloud technologies our team uses at ${BRAND.name}.`,
    },
  },
  {
    match: (p) => p === '/contact',
    meta: {
      title: `Contact Our Team — ${BRAND.name}`,
      description: `Get in touch with the ${BRAND.name} team directly via WhatsApp or email to discuss your website or software project.`,
    },
  },
  {
    match: (p) => p === '/resume' || p === '/cv',
    meta: {
      title: `Team Resume & Profile — ${BRAND.name}`,
      description: `View the engineering profile, technical skills, and delivery experience of ${BRAND.name}.`,
    },
  },
  {
    match: (p) => p === '/privacy-policy',
    meta: {
      title: `Privacy Policy — ${BRAND.name}`,
      description: `How ${BRAND.name} operates as a static, privacy-first website with zero enquiry form storage.`,
    },
  },
  {
    match: (p) => p === '/terms',
    meta: {
      title: `Terms & Engagement Guidelines — ${BRAND.name}`,
      description: `Scope, milestone, hosting ownership, and 45-day post-deploy support guidelines for ${BRAND.name} engagements.`,
    },
  },
]

export const NOT_FOUND_SEO: RouteSeoMeta = {
  title: `Page Not Found — ${BRAND.name}`,
  description: `The requested page could not be found on ${BRAND.name}.`,
  robots: 'noindex, nofollow',
}

export function getRouteSeoMeta(pathname: string): RouteSeoMeta {
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '')

  if (normalized.startsWith('/services/')) {
    const slug = normalized.slice('/services/'.length)
    const service = getServiceBySlug(slug)
    if (service) {
      return {
        title: `${service.title} — ${BRAND.name}`,
        description: service.shortDescription || service.seoDescription,
      }
    }
    return NOT_FOUND_SEO
  }

  if (normalized.startsWith('/projects/')) {
    const slug = normalized.slice('/projects/'.length)
    const project = getProjectBySlug(slug)
    if (project) {
      return {
        title: `${project.projectName} — ${BRAND.name}`,
        description: project.shortDescription || project.detailedDescription || BRAND.description,
      }
    }
    return NOT_FOUND_SEO
  }

  return ROUTE_SEO.find((entry) => entry.match(normalized))?.meta ?? NOT_FOUND_SEO
}

export function buildJsonLd(origin?: string, pathname = '/'): Record<string, unknown> {
  const baseUrl = (SITE_CONFIG.websiteUrl || origin || '').replace(/\/+$/, '')
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '')
  const ogImageUrl = baseUrl ? `${baseUrl}/og-image.png` : '/og-image.png'

  const orgSchema: Record<string, unknown> = {
    '@type': 'ProfessionalService',
    '@id': `${baseUrl}/#organization`,
    name: BRAND.name,
    description: BRAND.description,
    url: baseUrl,
    image: ogImageUrl,
    logo: baseUrl ? `${baseUrl}/favicon-48x48.png` : '/favicon-48x48.png',
    priceRange: '₹4,000+',
    ...(SITE_CONFIG.contactEmail ? { email: SITE_CONFIG.contactEmail } : {}),
    ...(SITE_CONFIG.whatsappNumber ? { telephone: `+${SITE_CONFIG.whatsappNumber}` } : {}),
    ...(SITE_CONFIG.location ? { areaServed: SITE_CONFIG.location } : {}),
  }

  const graph: Array<Record<string, unknown>> = [orgSchema]

  if (normalized === '/' || normalized === '/faq') {
    const faqs = getPublishedFaqs()
    if (faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.answer,
          },
        })),
      })
    }
  }

  if (normalized.startsWith('/services/')) {
    const slug = normalized.slice('/services/'.length)
    const service = getServiceBySlug(slug)
    if (service) {
      graph.push({
        '@type': 'Service',
        name: service.title,
        description: service.shortDescription || service.seoDescription,
        provider: { '@id': `${baseUrl}/#organization` },
        url: `${baseUrl}${normalized}`,
      })
      graph.push({
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'Services', item: `${baseUrl}/services` },
          { '@type': 'ListItem', position: 3, name: service.title, item: `${baseUrl}${normalized}` },
        ],
      })
    }
  }

  if (normalized.startsWith('/projects/')) {
    const slug = normalized.slice('/projects/'.length)
    const project = getProjectBySlug(slug)
    if (project) {
      graph.push({
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'Our Work', item: `${baseUrl}/our-work` },
          { '@type': 'ListItem', position: 3, name: project.projectName, item: `${baseUrl}${normalized}` },
        ],
      })
    }
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  }
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let tag = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attr, key)
    document.head.appendChild(tag)
  }
  tag.content = content
}

export function setDocumentSeo(meta: RouteSeoMeta, pathname?: string): void {
  if (typeof document === 'undefined') return
  document.title = meta.title
  upsertMeta('name', 'description', meta.description)
  upsertMeta('name', 'robots', meta.robots ?? 'index, follow')
  upsertMeta('property', 'og:title', meta.title)
  upsertMeta('property', 'og:description', meta.description)
  upsertMeta('property', 'og:type', 'website')
  upsertMeta('property', 'og:site_name', BRAND.name)
  upsertMeta('name', 'twitter:card', 'summary_large_image')
  upsertMeta('name', 'twitter:title', meta.title)
  upsertMeta('name', 'twitter:description', meta.description)

  if (typeof window !== 'undefined' && window.location?.origin) {
    const rawPath = pathname ?? window.location.pathname
    const resolvedPath = rawPath === '/' ? '/' : rawPath.replace(/\/+$/, '')
    const canonicalOrigin = (SITE_CONFIG.websiteUrl || window.location.origin).replace(/\/+$/, '')
    const canonicalUrl = `${canonicalOrigin}${resolvedPath}`
    const ogImageUrl = `${canonicalOrigin}/og-image.png`
    upsertMeta('property', 'og:url', canonicalUrl)
    upsertMeta('property', 'og:image', ogImageUrl)
    upsertMeta('property', 'og:image:width', '1200')
    upsertMeta('property', 'og:image:height', '630')
    upsertMeta('name', 'twitter:image', ogImageUrl)

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = canonicalUrl
  }
}

export function useRouteSeo(): void {
  const { pathname } = useLocation()

  useEffect(() => {
    const matched = getRouteSeoMeta(pathname)
    setDocumentSeo(matched, pathname)

    const scriptId = 'brand-jsonld'
    let jsonLd = document.getElementById(scriptId) as HTMLScriptElement | null
    if (!jsonLd) {
      jsonLd = document.createElement('script')
      jsonLd.id = scriptId
      jsonLd.type = 'application/ld+json'
      document.head.appendChild(jsonLd)
    }
    jsonLd.textContent = JSON.stringify(
      buildJsonLd(typeof window !== 'undefined' ? window.location.origin : '', pathname),
    )
  }, [pathname])
}
