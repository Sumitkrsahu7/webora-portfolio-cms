import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow'
export const PRODUCTION_HOST = 'velanture.com'
export const PRODUCTION_ORIGIN = 'https://velanture.com'
export const DEFAULT_KEY_LOCATION = 'https://velanture.com/d1dad884c0184e8cab983f865eaeece0.txt'
export const MAX_BATCH_SIZE = 10000

const ROUTE_FILE_MAP = [
  { match: (f) => f === 'portfolio-frontend/src/pages/Home.tsx', routes: ['/'] },
  {
    match: (f) =>
      f === 'portfolio-frontend/src/pages/About.tsx' ||
      f === 'portfolio-frontend/src/content/company.ts' ||
      f === 'portfolio-frontend/src/content/team.ts',
    routes: ['/about'],
  },
  {
    match: (f) =>
      f === 'portfolio-frontend/src/pages/Services.tsx' ||
      f === 'portfolio-frontend/src/pages/ServiceDetail.tsx' ||
      f === 'portfolio-frontend/src/content/services.ts' ||
      f === 'portfolio-frontend/src/data/serviceEducation.ts',
    routes: ['/services', '/services/*'],
  },
  {
    match: (f) =>
      f === 'portfolio-frontend/src/pages/OurWork.tsx' ||
      f === 'portfolio-frontend/src/pages/ProjectDetail.tsx' ||
      f === 'portfolio-frontend/src/content/projects.ts' ||
      f === 'portfolio-frontend/src/content/testimonials.ts',
    routes: ['/our-work', '/projects/*'],
  },
  {
    match: (f) =>
      f === 'portfolio-frontend/src/pages/Pricing.tsx' ||
      f === 'portfolio-frontend/src/content/pricing.ts',
    routes: ['/pricing'],
  },
  {
    match: (f) =>
      f === 'portfolio-frontend/src/pages/Faq.tsx' ||
      f === 'portfolio-frontend/src/content/faqs.ts',
    routes: ['/faq'],
  },
  {
    match: (f) => f === 'portfolio-frontend/src/pages/RequestQuote.tsx',
    routes: ['/request-quote'],
  },
  {
    match: (f) =>
      f === 'portfolio-frontend/src/pages/Experience.tsx' ||
      f === 'portfolio-frontend/src/content/experiences.ts',
    routes: ['/experience'],
  },
  {
    match: (f) => f === 'portfolio-frontend/src/pages/StaticPages.tsx',
    routes: ['/contact', '/skills'],
  },
  {
    match: (f) => f === 'portfolio-frontend/src/pages/LegalPages.tsx',
    routes: ['/privacy-policy', '/terms'],
  },
]

const GLOBAL_SITE_FILES = new Set([
  'portfolio-frontend/index.html',
  'portfolio-frontend/src/App.tsx',
  'portfolio-frontend/src/components/SiteLayout.tsx',
  'portfolio-frontend/src/hooks/useRouteSeo.ts',
  'portfolio-frontend/src/content/site-config.ts',
  'portfolio-frontend/src/config/brand.ts',
  'portfolio-frontend/vite.config.ts',
])

export function normalizeAndValidateCanonicalUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null
  const trimmed = rawUrl.trim()
  if (!trimmed) return null

  let parsed
  try {
    parsed = new URL(trimmed)
  } catch {
    return null
  }

  if (parsed.protocol !== 'https:') return null
  if (parsed.hostname.toLowerCase() !== PRODUCTION_HOST) return null
  if (parsed.port || parsed.username || parsed.password) return null
  if (parsed.search || parsed.hash) return null

  const normalizedPath =
    parsed.pathname === '/' ? '/' : parsed.pathname.replace(/\/+$/, '')

  return `${PRODUCTION_ORIGIN}${normalizedPath}`
}

export function parseSitemapUrls(xml) {
  if (!xml || typeof xml !== 'string') return new Set()
  const urls = new Set()
  const matches = xml.matchAll(/<loc>\s*([^<\s][^<]*?)\s*<\/loc>/gi)
  for (const match of matches) {
    const normalized = normalizeAndValidateCanonicalUrl(match[1])
    if (normalized) urls.add(normalized)
  }
  return urls
}

export function setsEqual(a, b) {
  if (a.size !== b.size) return false
  for (const item of a) {
    if (!b.has(item)) return false
  }
  return true
}

export function isValidFullSha(sha) {
  return typeof sha === 'string' && /^[0-9a-f]{40}$/i.test(sha.trim())
}

export function computeSha256(content) {
  return crypto.createHash('sha256').update(content).digest('hex')
}

export function mapChangedFilesToRoutes(changedFiles, currentSitemapUrls) {
  const validSet = new Set(
    [...currentSitemapUrls].map(normalizeAndValidateCanonicalUrl).filter(Boolean),
  )
  const matched = new Set()

  for (const rawFile of changedFiles) {
    const file = String(rawFile).replace(/\\/g, '/').trim()
    if (!file) continue

    if (GLOBAL_SITE_FILES.has(file)) {
      for (const url of validSet) matched.add(url)
      return matched
    }

    for (const rule of ROUTE_FILE_MAP) {
      if (!rule.match(file)) continue
      for (const pattern of rule.routes) {
        if (pattern.endsWith('/*')) {
          const prefix = `${PRODUCTION_ORIGIN}${pattern.slice(0, -1)}`
          for (const url of validSet) {
            if (url.startsWith(prefix)) matched.add(url)
          }
        } else {
          const candidate = normalizeAndValidateCanonicalUrl(`${PRODUCTION_ORIGIN}${pattern}`)
          if (candidate && validSet.has(candidate)) {
            matched.add(candidate)
          }
        }
      }
    }
  }

  return matched
}

export async function checkUrlStatus(url, fetchImpl = fetch, timeoutMs = 10000) {
  let res = await fetchImpl(url, {
    method: 'HEAD',
    redirect: 'manual',
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (res.status === 405 || res.status === 501) {
    res = await fetchImpl(url, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    })
  }
  return res.status
}

export async function evaluateRemovedUrls(removedUrls, fetchImpl = fetch) {
  const approvedRemoved = []
  const skippedRemoved = []

  for (const rawUrl of removedUrls) {
    const url = normalizeAndValidateCanonicalUrl(rawUrl)
    if (!url) continue

    try {
      const status = await checkUrlStatus(url, fetchImpl)
      if (status >= 300 && status < 400) {
        skippedRemoved.push({ url, status, reason: 'redirected' })
      } else if (status === 404 || status === 410) {
        approvedRemoved.push(url)
      } else {
        skippedRemoved.push({ url, status, reason: `unexpected_status_${status}` })
      }
    } catch (err) {
      skippedRemoved.push({
        url,
        status: 0,
        reason: err instanceof Error ? err.message : 'network_error',
      })
    }
  }

  return { approvedRemoved, skippedRemoved }
}

export async function filterLiveNonRedirectingUrls(urls, fetchImpl = fetch) {
  const verified = []
  const rejected = []

  for (const rawUrl of urls) {
    const url = normalizeAndValidateCanonicalUrl(rawUrl)
    if (!url) {
      rejected.push({ url: rawUrl, reason: 'invalid_canonical_url' })
      continue
    }
    try {
      const status = await checkUrlStatus(url, fetchImpl)
      if (status === 200) {
        verified.push(url)
      } else {
        rejected.push({ url, reason: `http_${status}` })
      }
    } catch (err) {
      rejected.push({
        url,
        reason: err instanceof Error ? err.message : 'network_error',
      })
    }
  }

  return { verified: [...new Set(verified)], rejected }
}

export async function verifyKeyFile(keyLocation, expectedKey, fetchImpl = fetch) {
  const res = await fetchImpl(keyLocation, {
    method: 'GET',
    redirect: 'manual',
    signal: AbortSignal.timeout(10000),
  })
  if (res.status !== 200) {
    return { ok: false, reason: `Key verification URL returned HTTP ${res.status}` }
  }
  const body = (await res.text()).trim()
  if (body !== expectedKey.trim()) {
    return { ok: false, reason: 'Key verification file contents do not match INDEXNOW_KEY' }
  }
  return { ok: true }
}

export async function waitForProductionDeployment({
  expectedSitemapUrls,
  expectedCommit,
  expectedSitemapSha256,
  keyLocation,
  expectedKey,
  fetchImpl = fetch,
  sleepImpl = (ms) => new Promise((r) => setTimeout(r, ms)),
  maxAttempts = 12,
  intervalMs = 15000,
}) {
  if (!isValidFullSha(expectedCommit)) {
    return {
      ok: false,
      reason: `Expected deployment commit must be a valid 40-character hex SHA (got "${expectedCommit || ''}")`,
      attempts: 0,
    }
  }
  if (!expectedSitemapSha256 || !/^[0-9a-f]{64}$/i.test(expectedSitemapSha256)) {
    return {
      ok: false,
      reason: 'Expected sitemapSha256 is missing or invalid',
      attempts: 0,
    }
  }

  const normalizedExpectedCommit = expectedCommit.trim().toLowerCase()
  const normalizedExpectedHash = expectedSitemapSha256.trim().toLowerCase()
  let lastReason = 'Deployment readiness check did not run'

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const homeRes = await fetchImpl(`${PRODUCTION_ORIGIN}/`, {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(10000),
      })
      if (homeRes.status !== 200) {
        lastReason = `Homepage returned HTTP ${homeRes.status}`
      } else {
        const keyCheck = await verifyKeyFile(keyLocation, expectedKey, fetchImpl)
        if (!keyCheck.ok) {
          lastReason = keyCheck.reason
        } else {
          const sitemapRes = await fetchImpl(`${PRODUCTION_ORIGIN}/sitemap.xml`, {
            method: 'GET',
            redirect: 'manual',
            signal: AbortSignal.timeout(10000),
          })
          if (sitemapRes.status !== 200) {
            lastReason = `Live sitemap.xml returned HTTP ${sitemapRes.status}`
          } else {
            const liveXml = await sitemapRes.text()
            const liveUrls = parseSitemapUrls(liveXml)
            if (!setsEqual(liveUrls, expectedSitemapUrls)) {
              lastReason = `Live sitemap (${liveUrls.size} URLs) does not yet match expected commit sitemap (${expectedSitemapUrls.size} URLs)`
            } else {
              const manifestRes = await fetchImpl(`${PRODUCTION_ORIGIN}/deployment.json`, {
                method: 'GET',
                redirect: 'manual',
                signal: AbortSignal.timeout(10000),
              })
              if (manifestRes.status !== 200) {
                lastReason = `Live deployment.json returned HTTP ${manifestRes.status}`
              } else {
                let manifest
                try {
                  manifest = JSON.parse(await manifestRes.text())
                } catch {
                  manifest = null
                }
                if (!manifest || typeof manifest !== 'object') {
                  lastReason = 'Live deployment.json is not valid JSON'
                } else if (
                  typeof manifest.commit !== 'string' ||
                  manifest.commit.trim().toLowerCase() !== normalizedExpectedCommit
                ) {
                  lastReason = `Live deployment.json commit (${manifest.commit || 'missing'}) does not match expected commit (${normalizedExpectedCommit.slice(0, 12)})`
                } else if (
                  typeof manifest.sitemapSha256 !== 'string' ||
                  manifest.sitemapSha256.trim().toLowerCase() !== normalizedExpectedHash
                ) {
                  lastReason = 'Live deployment.json sitemapSha256 does not match expected dist/sitemap.xml hash'
                } else {
                  return { ok: true, liveUrls, manifest, attempts: attempt }
                }
              }
            }
          }
        }
      }
    } catch (err) {
      lastReason = err instanceof Error ? err.message : 'Network error during readiness poll'
    }

    if (attempt < maxAttempts) {
      await sleepImpl(intervalMs)
    }
  }

  return { ok: false, reason: lastReason, attempts: maxAttempts }
}

export async function submitToIndexNow({
  urls,
  key,
  keyLocation = DEFAULT_KEY_LOCATION,
  fetchImpl = fetch,
  sleepImpl = (ms) => new Promise((r) => setTimeout(r, ms)),
  maxRetries = 3,
}) {
  const validUrls = [...new Set(urls.map(normalizeAndValidateCanonicalUrl).filter(Boolean))]
  if (validUrls.length === 0) {
    return { submitted: 0, batches: 0, skipped: true }
  }

  let totalSubmitted = 0
  let batches = 0

  for (let i = 0; i < validUrls.length; i += MAX_BATCH_SIZE) {
    const chunk = validUrls.slice(i, i + MAX_BATCH_SIZE)
    batches++

    let succeeded = false
    let lastStatus = 0
    let lastError = ''

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const res = await fetchImpl(INDEXNOW_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify({
            host: PRODUCTION_HOST,
            key,
            keyLocation,
            urlList: chunk,
          }),
          signal: AbortSignal.timeout(15000),
        })

        lastStatus = res.status
        if (res.status === 200 || res.status === 202) {
          console.log(`IndexNow batch ${batches}: HTTP ${res.status} (${chunk.length} URL(s) submitted).`)
          totalSubmitted += chunk.length
          succeeded = true
          break
        }

        const retryable = res.status === 429 || res.status >= 500
        lastError = `HTTP ${res.status}`
        if (!retryable || attempt === maxRetries) {
          throw new Error(`IndexNow submission failed with HTTP ${res.status} (batch ${batches})`)
        }
      } catch (err) {
        if (lastStatus && lastStatus !== 429 && lastStatus < 500) {
          throw err
        }
        lastError = err instanceof Error ? err.message : 'Network error'
        if (attempt === maxRetries) {
          throw new Error(`IndexNow submission failed after ${maxRetries} attempts: ${lastError}`)
        }
      }

      await sleepImpl(attempt * 2000)
    }

    if (!succeeded) {
      throw new Error(`IndexNow submission failed for batch ${batches}: ${lastError}`)
    }
  }

  return { submitted: totalSubmitted, batches, skipped: false }
}

export function resolveRepoRoot(fromDir = path.dirname(fileURLToPath(import.meta.url))) {
  return path.resolve(fromDir, '../..')
}

export function getGitChangedFiles(
  baseRef,
  headRef = 'HEAD',
  execImpl = execFileSync,
  repoRoot = resolveRepoRoot(),
) {
  if (!baseRef || /^0+$/.test(baseRef)) {
    throw new Error('INDEXNOW_BASE_REF is required and must be a valid non-zero Git commit SHA.')
  }
  try {
    const output = execImpl(
      'git',
      ['diff', '--name-only', baseRef, headRef || 'HEAD'],
      { cwd: repoRoot, encoding: 'utf8' },
    )
    return output
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err)
    throw new Error(`Failed to compute Git diff between ${baseRef} and ${headRef || 'HEAD'}: ${detail}`)
  }
}

export async function loadPreviousSitemapUrls(prevSitemapPath, fsImpl = fs) {
  if (!prevSitemapPath) {
    throw new Error('INDEXNOW_PREV_SITEMAP_PATH is required to establish the previous sitemap baseline.')
  }
  let prevXml
  try {
    prevXml = await fsImpl.readFile(prevSitemapPath, 'utf8')
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err)
    throw new Error(`Failed to read previous sitemap baseline at ${prevSitemapPath}: ${detail}`)
  }
  const parsed = parseSitemapUrls(prevXml)
  if (parsed.size === 0) {
    throw new Error(`Previous sitemap baseline at ${prevSitemapPath} contains no valid https://velanture.com/ URLs.`)
  }
  return parsed
}

async function main() {
  const args = new Set(process.argv.slice(2))
  const submitAll = args.has('--all') || process.env.INDEXNOW_SUBMIT_ALL === 'true'
  const indexNowKey = (process.env.INDEXNOW_KEY || '').trim()
  const keyLocation = (process.env.INDEXNOW_KEY_LOCATION || DEFAULT_KEY_LOCATION).trim()

  if (!indexNowKey) {
    throw new Error('INDEXNOW_KEY environment variable is required.')
  }

  const expectedCommit = (process.env.INDEXNOW_HEAD_REF || process.env.GITHUB_SHA || '').trim()
  if (!isValidFullSha(expectedCommit)) {
    throw new Error('INDEXNOW_HEAD_REF (or GITHUB_SHA) must be a valid 40-character Git commit SHA.')
  }

  const __dirname = path.dirname(fileURLToPath(import.meta.url))
  const distDir = path.resolve(__dirname, '../dist')
  const expectedXml = await fs.readFile(path.join(distDir, 'sitemap.xml'), 'utf8')
  const expectedSitemapUrls = parseSitemapUrls(expectedXml)

  if (expectedSitemapUrls.size === 0) {
    throw new Error('Expected dist/sitemap.xml contains no valid https://velanture.com/ URLs.')
  }

  const expectedSitemapSha256 = computeSha256(expectedXml)

  let previousSitemapUrls = new Set()
  if (!submitAll) {
    previousSitemapUrls = await loadPreviousSitemapUrls(process.env.INDEXNOW_PREV_SITEMAP_PATH)
  }

  const readiness = await waitForProductionDeployment({
    expectedSitemapUrls,
    expectedCommit,
    expectedSitemapSha256,
    keyLocation,
    expectedKey: indexNowKey,
  })
  if (!readiness.ok) {
    throw new Error(`Production readiness verification failed: ${readiness.reason}`)
  }
  console.log(`Production readiness verified after ${readiness.attempts} attempt(s).`)

  let candidateLiveUrls = []
  let approvedRemovedUrls = []

  if (submitAll) {
    candidateLiveUrls = [...readiness.liveUrls]
  } else {
    const addedUrls = [...expectedSitemapUrls].filter((u) => !previousSitemapUrls.has(u))
    const removedUrls = [...previousSitemapUrls].filter((u) => !expectedSitemapUrls.has(u))
    const changedFiles = getGitChangedFiles(
      process.env.INDEXNOW_BASE_REF,
      process.env.INDEXNOW_HEAD_REF || 'HEAD',
    )
    const modifiedRouteUrls = [...mapChangedFilesToRoutes(changedFiles, expectedSitemapUrls)]

    candidateLiveUrls = [...new Set([...addedUrls, ...modifiedRouteUrls])]

    if (removedUrls.length > 0) {
      const removedEval = await evaluateRemovedUrls(removedUrls)
      approvedRemovedUrls = removedEval.approvedRemoved
      for (const skipped of removedEval.skippedRemoved) {
        console.log(`Removed URL skipped (${skipped.reason}, HTTP ${skipped.status}): ${skipped.url}`)
      }
    }
  }

  const { verified: verifiedLiveUrls, rejected } = await filterLiveNonRedirectingUrls(candidateLiveUrls)
  for (const item of rejected) {
    console.log(`Skipped candidate URL (${item.reason}): ${item.url}`)
  }

  const finalUrls = [...new Set([...verifiedLiveUrls, ...approvedRemovedUrls])]
  if (finalUrls.length === 0) {
    console.log('No changed, added, or deleted canonical URLs to submit to IndexNow.')
    return
  }

  const result = await submitToIndexNow({
    urls: finalUrls,
    key: indexNowKey,
    keyLocation,
  })
  console.log(`IndexNow completed: ${result.submitted} URL(s) submitted across ${result.batches} batch(es).`)
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))

if (isDirectExecution) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err))
    process.exitCode = 1
  })
}
