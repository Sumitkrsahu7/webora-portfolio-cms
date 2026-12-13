import crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const distDir = path.join(rootDir, 'dist')
const ssrDir = path.join(rootDir, 'dist-ssr')

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function injectHeadTags(template, { seo, jsonLd, canonicalUrl, ogImageUrl, siteName }) {
  const escapedTitle = escapeHtml(seo.title)
  const escapedDesc = escapeHtml(seo.description)
  const robots = escapeHtml(seo.robots ?? 'index, follow')
  const escapedCanonical = canonicalUrl ? escapeHtml(canonicalUrl) : ''
  const escapedOgImage = escapeHtml(ogImageUrl || 'https://velanture.com/og-image.png')
  const escapedSiteName = escapeHtml(siteName)
  const escapedImageAlt = escapeHtml(`${siteName} — Software Development & Digital Solutions`)

  const extraMeta = [
    `<meta name="robots" content="${robots}" />`,
    `<meta property="og:title" content="${escapedTitle}" />`,
    `<meta property="og:description" content="${escapedDesc}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${escapedSiteName}" />`,
    `<meta property="og:image" content="${escapedOgImage}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${escapedImageAlt}" />`,
    ...(canonicalUrl ? [`<meta property="og:url" content="${escapedCanonical}" />`] : []),
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapedTitle}" />`,
    `<meta name="twitter:description" content="${escapedDesc}" />`,
    `<meta name="twitter:image" content="${escapedOgImage}" />`,
    ...(canonicalUrl ? [`<link rel="canonical" href="${escapedCanonical}" />`] : []),
    `<script id="brand-jsonld" type="application/ld+json">${JSON.stringify(jsonLd)}</script>`,
  ].join('\n    ')

  let out = template
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapedTitle}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapedDesc}" />`,
    )

  out = out.replace('</head>', `    ${extraMeta}\n  </head>`)
  return out
}

async function main() {
  const templatePath = path.join(distDir, 'index.html')
  const template = await fs.readFile(templatePath, 'utf8')
  const ssrEntryUrl = pathToFileURL(path.join(ssrDir, 'entry-server.js')).href
  const { render, getPrerenderRoutes } = await import(ssrEntryUrl)

  const routes = getPrerenderRoutes()
  for (const route of routes) {
    const rendered = render(route)
    const withHead = injectHeadTags(template, rendered)
    const finalHtml = withHead.replace(
      '<div id="root"></div>',
      `<div id="root">${rendered.html}</div>`,
    )

    if (route === '/') {
      await fs.writeFile(templatePath, finalHtml, 'utf8')
    } else {
      const outDir = path.join(distDir, route.replace(/^\/+/, ''))
      await fs.mkdir(outDir, { recursive: true })
      await fs.writeFile(path.join(outDir, 'index.html'), finalHtml, 'utf8')
    }
  }

  // Generate custom 404.html for Cloudflare Pages and Render Static Sites
  const notFoundRendered = render('/__not_found__')
  const notFoundHead = injectHeadTags(template, notFoundRendered)
  const notFoundHtml = notFoundHead.replace(
    '<div id="root"></div>',
    `<div id="root">${notFoundRendered.html}</div>`,
  )
  await fs.writeFile(path.join(distDir, '404.html'), notFoundHtml, 'utf8')

  // Clean up temporary SSR bundle
  await fs.rm(ssrDir, { recursive: true, force: true })

  // Generate deployment.json manifest after final sitemap.xml is on disk
  let commitSha = (process.env.RENDER_GIT_COMMIT || process.env.GITHUB_SHA || '').trim()
  if (!commitSha) {
    try {
      commitSha = execFileSync('git', ['rev-parse', 'HEAD'], {
        cwd: rootDir,
        encoding: 'utf8',
      }).trim()
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err)
      throw new Error(`Unable to determine 40-character Git commit SHA for deployment.json: ${detail}`)
    }
  }
  if (!/^[0-9a-f]{40}$/i.test(commitSha)) {
    throw new Error(`Invalid Git commit SHA for deployment.json: expected 40 hex characters, got "${commitSha}".`)
  }

  const sitemapXml = await fs.readFile(path.join(distDir, 'sitemap.xml'), 'utf8')
  const sitemapSha256 = crypto.createHash('sha256').update(sitemapXml).digest('hex')
  await fs.writeFile(
    path.join(distDir, 'deployment.json'),
    `${JSON.stringify({ commit: commitSha.toLowerCase(), sitemapSha256 }, null, 2)}\n`,
    'utf8',
  )

  console.log(`Prerendered ${routes.length} routes + 404.html into ${distDir}`)
}

main().catch((err) => {
  console.error('Prerender failed:', err)
  process.exit(1)
})
