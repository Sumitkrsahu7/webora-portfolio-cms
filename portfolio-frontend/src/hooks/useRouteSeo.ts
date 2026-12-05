import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { BRAND } from '../config/brand'

interface RouteSeoMeta {
  title: string
  description: string
  robots?: string
}

const ROUTE_SEO: Array<{ match: (path: string) => boolean; meta: RouteSeoMeta }> = [
  {
    match: (p) => p === '/',
    meta: {
      title: `${BRAND.name} — ${BRAND.tagline}`,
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
    match: (p) => p.startsWith('/services'),
    meta: {
      title: `Our Services — ${BRAND.name}`,
      description: `Explore ${BRAND.name} services including business websites, e-commerce development, custom web applications, UI/UX design, and maintenance.`,
    },
  },
  {
    match: (p) => p === '/our-work' || p.startsWith('/projects'),
    meta: {
      title: `Our Work & Client Results — ${BRAND.name}`,
      description: `Browse client websites, web application case studies, written reviews, and client video stories built by the ${BRAND.name} team.`,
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
      title: `Request a Quote — ${BRAND.name}`,
      description: `Submit your project requirements, package preference, budget range, and timeline to receive a custom proposal from the ${BRAND.name} team.`,
    },
  },
  {
    match: (p) => p === '/faq',
    meta: {
      title: `Frequently Asked Questions — ${BRAND.name}`,
      description: `Answers to common questions on ${BRAND.name} website pricing, timelines, CMS ownership, domain/hosting separation, and post-launch support.`,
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
    match: (p) => p === '/resume' || p === '/cv',
    meta: {
      title: `Team Capability Summary — ${BRAND.name}`,
      description: `Printable technical capability summary, skills, and project experience from ${BRAND.name}.`,
    },
  },
  {
    match: (p) => p === '/profile',
    meta: {
      title: `Team Profile — ${BRAND.name}`,
      description: `Overview, links, and technical capabilities of ${BRAND.name}.`,
    },
  },
  {
    match: (p) => p === '/contact',
    meta: {
      title: `Contact Our Team — ${BRAND.name}`,
      description: `Get in touch with the ${BRAND.name} team via inquiry form, email, or WhatsApp to discuss your website or software project.`,
    },
  },
  {
    match: (p) => p === '/privacy-policy',
    meta: {
      title: `Privacy Policy — ${BRAND.name}`,
      description: `How ${BRAND.name} collects, uses, and protects inquiry and project communication data.`,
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

const NOT_FOUND_SEO: RouteSeoMeta = {
  title: `Page Not Found — ${BRAND.name}`,
  description: `The requested page could not be found on ${BRAND.name}.`,
  robots: 'noindex, nofollow',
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
  document.title = meta.title
  upsertMeta('name', 'description', meta.description)
  upsertMeta('name', 'robots', meta.robots ?? 'index, follow')
  upsertMeta('property', 'og:title', meta.title)
  upsertMeta('property', 'og:description', meta.description)
  upsertMeta('property', 'og:type', 'website')
  upsertMeta('property', 'og:site_name', BRAND.name)
  upsertMeta('name', 'twitter:card', 'summary')
  upsertMeta('name', 'twitter:title', meta.title)
  upsertMeta('name', 'twitter:description', meta.description)

  if (typeof window !== 'undefined' && window.location?.origin) {
    const resolvedPath = pathname ?? window.location.pathname
    const canonicalUrl = `${BRAND.websiteUrl || window.location.origin}${resolvedPath}`
    upsertMeta('property', 'og:url', canonicalUrl)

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
    const matched = ROUTE_SEO.find((entry) => entry.match(pathname))?.meta ?? NOT_FOUND_SEO
    setDocumentSeo(matched, pathname)

    // Inject Organization / ProfessionalService JSON-LD once
    const scriptId = 'brand-jsonld'
    let jsonLd = document.getElementById(scriptId) as HTMLScriptElement | null
    if (!jsonLd) {
      jsonLd = document.createElement('script')
      jsonLd.id = scriptId
      jsonLd.type = 'application/ld+json'
      document.head.appendChild(jsonLd)
    }
    jsonLd.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ProfessionalService',
      name: BRAND.name,
      description: BRAND.description,
      url: BRAND.websiteUrl || (typeof window !== 'undefined' ? window.location.origin : ''),
      ...(BRAND.email ? { email: BRAND.email } : {}),
      ...(BRAND.location ? { areaServed: BRAND.location } : {}),
    })
  }, [pathname])
}
