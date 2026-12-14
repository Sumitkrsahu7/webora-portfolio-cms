import React from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import App from './App'
import { SITE_CONFIG, getPublishedProjects, getPublishedServices } from './content'
import { buildJsonLd, getRouteSeoMeta } from './hooks/useRouteSeo'

export function getPrerenderRoutes(): string[] {
  const staticRoutes = [
    '/',
    '/about',
    '/services',
    '/our-work',
    '/pricing',
    '/request-quote',
    '/faq',
    '/experience',
    '/skills',
    '/contact',
    '/privacy-policy',
    '/terms',
  ]

  const serviceRoutes = getPublishedServices().map((s) => `/services/${s.slug}`)
  const projectRoutes = getPublishedProjects().map((p) => `/projects/${p.slug}`)

  return Array.from(new Set([...staticRoutes, ...serviceRoutes, ...projectRoutes]))
}

export function render(url: string) {
  const html = renderToString(
    <React.StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </React.StrictMode>,
  )

  const seo = getRouteSeoMeta(url)
  const jsonLd = buildJsonLd(SITE_CONFIG.websiteUrl, url)
  const isNoindex = Boolean(seo.robots && seo.robots.toLowerCase().includes('noindex'))
  const canonicalUrl = isNoindex
    ? null
    : `${SITE_CONFIG.websiteUrl}${url === '/' ? '/' : url}`
  const ogImageUrl = `${SITE_CONFIG.websiteUrl}/og-image.png`

  return {
    html,
    seo,
    jsonLd,
    canonicalUrl,
    ogImageUrl,
    siteName: SITE_CONFIG.companyName,
  }
}
