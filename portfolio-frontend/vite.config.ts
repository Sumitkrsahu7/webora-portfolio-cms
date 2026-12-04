import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const SITEMAP_PATHS = [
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
  '/resume',
  '/privacy-policy',
  '/terms',
]

function brandHtmlAndSitemapPlugin(mode: string): Plugin {
  const env = loadEnv(mode, '.', 'VITE_')
  const brandName = (env.VITE_BRAND_NAME || 'VELANTURE').trim()
  const brandTagline = (env.VITE_BRAND_TAGLINE || 'A Collaborative Digital Solutions Team').trim()
  const brandDescription = (
    env.VITE_BRAND_DESCRIPTION ||
    `${brandName} — Software development, business websites, e-commerce platforms, custom web applications, and ongoing maintenance by a collaborative engineering team.`
  ).trim()

  const rawSiteUrl = (env.VITE_BRAND_WEBSITE_URL || '').trim().replace(/\/+$/, '')
  const canonicalOrigin = /^https:\/\//i.test(rawSiteUrl)
    ? rawSiteUrl
    : 'https://velanture.vercel.app'

  return {
    name: 'brand-html-and-sitemap',
    transformIndexHtml(html) {
      return html
        .replace(/__BRAND_NAME__/g, brandName)
        .replace(/__BRAND_TAGLINE__/g, brandTagline)
        .replace(/__BRAND_DESCRIPTION__/g, brandDescription)
    },
    generateBundle() {
      const urls = SITEMAP_PATHS.map(
        (p) => `  <url><loc>${canonicalOrigin}${p}</loc></url>`,
      ).join('\n')
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: xml,
      })
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), brandHtmlAndSitemapPlugin(mode)],
}))
