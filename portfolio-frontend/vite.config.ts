import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { services } from './src/content/services'
import { projects } from './src/content/projects'

const STATIC_SITEMAP_PATHS = [
  '/',
  '/services',
  '/our-work',
  '/pricing',
  '/about',
  '/faq',
  '/request-quote',
  '/contact',
  '/experience',
  '/skills',
  '/privacy-policy',
  '/terms',
]

function brandHtmlAndSitemapPlugin(mode: string): Plugin {
  const env = loadEnv(mode, '.', 'VITE_')
  const brandName = (env.VITE_BRAND_NAME || 'Velanture').trim()
  const brandTagline = (env.VITE_BRAND_TAGLINE || 'Software Development & Digital Solutions').trim()
  const brandDescription = (
    env.VITE_BRAND_DESCRIPTION ||
    `${brandName} — Software development, business websites, e-commerce platforms, custom web applications, and ongoing maintenance.`
  ).trim()

  const rawSiteUrl = (env.VITE_SITE_URL || env.VITE_BRAND_WEBSITE_URL || '').trim().replace(/\/+$/, '')
  const canonicalOrigin =
    /^https:\/\//i.test(rawSiteUrl) && !/(onrender\.com|pages\.dev)/i.test(rawSiteUrl)
      ? rawSiteUrl
      : 'https://velanture.com'

  const dynamicServicePaths = services
    .filter((s) => s.published)
    .map((s) => `/services/${s.slug}`)
  const dynamicProjectPaths = projects
    .filter((p) => p.published && !p.id.startsWith('proj-sample-'))
    .map((p) => `/projects/${p.slug}`)

  const allPaths = Array.from(
    new Set(
      [...STATIC_SITEMAP_PATHS, ...dynamicServicePaths, ...dynamicProjectPaths].map((p) =>
        p === '/' ? '/' : p.replace(/\/+$/, ''),
      ),
    ),
  )

  return {
    name: 'brand-html-and-sitemap',
    transformIndexHtml(html) {
      return html
        .replace(/__BRAND_NAME__/g, brandName)
        .replace(/__BRAND_TAGLINE__/g, brandTagline)
        .replace(/__BRAND_DESCRIPTION__/g, brandDescription)
    },
    generateBundle(options) {
      // Only emit sitemap.xml / robots.txt during the client build
      if (options.dir && options.dir.includes('dist-ssr')) return

      const urls = allPaths.map((p) => `  <url><loc>${canonicalOrigin}${p}</loc></url>`).join('\n')
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: xml,
      })

      const robots = `User-agent: *\nAllow: /\n\nSitemap: ${canonicalOrigin}/sitemap.xml\n`
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: robots,
      })
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), brandHtmlAndSitemapPlugin(mode)],
}))
