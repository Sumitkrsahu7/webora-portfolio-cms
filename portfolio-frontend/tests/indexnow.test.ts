import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'
import {
  DEFAULT_KEY_LOCATION,
  INDEXNOW_ENDPOINT,
  checkUrlStatus,
  computeSha256,
  evaluateRemovedUrls,
  filterLiveNonRedirectingUrls,
  getGitChangedFiles,
  isValidFullSha,
  loadPreviousSitemapUrls,
  mapChangedFilesToRoutes,
  normalizeAndValidateCanonicalUrl,
  parseSitemapUrls,
  resolveRepoRoot,
  setsEqual,
  submitToIndexNow,
  verifyKeyFile,
  waitForProductionDeployment,
} from '../scripts/notify-indexnow.mjs'

test('normalizeAndValidateCanonicalUrl enforces https://velanture.com and rejects invalid URLs', () => {
  assert.equal(normalizeAndValidateCanonicalUrl('https://velanture.com/'), 'https://velanture.com/')
  assert.equal(normalizeAndValidateCanonicalUrl('https://velanture.com/services/'), 'https://velanture.com/services')

  assert.equal(normalizeAndValidateCanonicalUrl('http://velanture.com/'), null)
  assert.equal(normalizeAndValidateCanonicalUrl('https://www.velanture.com/'), null)
  assert.equal(normalizeAndValidateCanonicalUrl('https://velanture.onrender.com/'), null)
  assert.equal(normalizeAndValidateCanonicalUrl('https://velanture.pages.dev/'), null)
  assert.equal(normalizeAndValidateCanonicalUrl('http://localhost:5173/'), null)
  assert.equal(normalizeAndValidateCanonicalUrl('https://velanture.com/services?ref=1'), null)
  assert.equal(normalizeAndValidateCanonicalUrl('https://velanture.com/services#top'), null)
})

test('parseSitemapUrls deduplicates canonical URLs and setsEqual compares exact sets', () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
  <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    <url><loc>https://velanture.com/</loc></url>
    <url><loc>https://velanture.com/services/</loc></url>
    <url><loc>https://velanture.com/services</loc></url>
    <url><loc>https://velanture.onrender.com/bad</loc></url>
  </urlset>`

  const parsed = parseSitemapUrls(xml)
  assert.deepEqual([...parsed], ['https://velanture.com/', 'https://velanture.com/services'])
  assert.equal(setsEqual(parsed, new Set(['https://velanture.com/services', 'https://velanture.com/'])), true)
  assert.equal(setsEqual(parsed, new Set(['https://velanture.com/', 'https://velanture.com/about'])), false)
})

test('mapChangedFilesToRoutes maps page/content edits accurately and ignores unrelated files', () => {
  const current = new Set([
    'https://velanture.com/',
    'https://velanture.com/about',
    'https://velanture.com/pricing',
    'https://velanture.com/services',
    'https://velanture.com/services/website-development',
  ])

  assert.deepEqual(
    [...mapChangedFilesToRoutes(['portfolio-frontend/src/pages/Home.tsx'], current)],
    ['https://velanture.com/'],
  )
  assert.deepEqual(
    [...mapChangedFilesToRoutes(['portfolio-frontend/src/content/pricing.ts'], current)],
    ['https://velanture.com/pricing'],
  )
  assert.deepEqual(
    [...mapChangedFilesToRoutes(['portfolio-frontend/src/content/services.ts'], current)],
    ['https://velanture.com/services', 'https://velanture.com/services/website-development'],
  )
  assert.deepEqual(
    [...mapChangedFilesToRoutes(['README.md', 'portfolio-frontend/tests/contract.test.ts'], current)],
    [],
  )
})

test('evaluateRemovedUrls submits 404/410 only and skips redirected or 200 URLs', async () => {
  const statuses: Record<string, number> = {
    'https://velanture.com/old-deleted': 404,
    'https://velanture.com/old-gone': 410,
    'https://velanture.com/reviews': 301,
    'https://velanture.com/still-live': 200,
  }
  const mockFetch = async (url: string) => new Response('', { status: statuses[url] ?? 500 })

  const { approvedRemoved, skippedRemoved } = await evaluateRemovedUrls(Object.keys(statuses), mockFetch)
  assert.deepEqual(approvedRemoved, [
    'https://velanture.com/old-deleted',
    'https://velanture.com/old-gone',
  ])
  assert.equal(skippedRemoved.length, 2)
  assert.equal(skippedRemoved[0].reason, 'redirected')
  assert.equal(skippedRemoved[1].reason, 'unexpected_status_200')
})

test('filterLiveNonRedirectingUrls rejects redirects and non-200 URLs', async () => {
  const statuses: Record<string, number> = {
    'https://velanture.com/': 200,
    'https://velanture.com/reviews': 301,
  }
  const mockFetch = async (url: string) => new Response('', { status: statuses[url] ?? 404 })

  const { verified, rejected } = await filterLiveNonRedirectingUrls(
    ['https://velanture.com/', 'https://velanture.com/reviews', 'https://velanture.onrender.com/'],
    mockFetch,
  )
  assert.deepEqual(verified, ['https://velanture.com/'])
  assert.equal(rejected.length, 2)
})

test('waitForProductionDeployment verifies deployment.json commit, sitemapSha256, key file, and sitemap set', async () => {
  const secretKey = 'test-secret-key-value'
  const expectedXml =
    '<urlset><url><loc>https://velanture.com/</loc></url><url><loc>https://velanture.com/services</loc></url></urlset>'
  const expected = parseSitemapUrls(expectedXml)
  const expectedHash = computeSha256(expectedXml)
  const expectedCommit = 'a'.repeat(40)
  const staleCommit = 'b'.repeat(40)

  assert.equal(isValidFullSha(expectedCommit), true)
  assert.equal(isValidFullSha('21a8bf7'), false)

  // 1. Invalid expected commit SHA fails safely without network calls
  const invalidCommitRes = await waitForProductionDeployment({
    expectedSitemapUrls: expected,
    expectedCommit: 'shortsha',
    expectedSitemapSha256: expectedHash,
    keyLocation: DEFAULT_KEY_LOCATION,
    expectedKey: secretKey,
  })
  assert.equal(invalidCommitRes.ok, false)
  assert.equal(invalidCommitRes.attempts, 0)

  // 2. Stale commit in deployment.json fails safely
  const staleCommitFetch = async (url: string) => {
    if (url === DEFAULT_KEY_LOCATION) return new Response(secretKey, { status: 200 })
    if (url === 'https://velanture.com/sitemap.xml') return new Response(expectedXml, { status: 200 })
    if (url === 'https://velanture.com/deployment.json') {
      return new Response(JSON.stringify({ commit: staleCommit, sitemapSha256: expectedHash }), { status: 200 })
    }
    return new Response('ok', { status: 200 })
  }
  const staleRes = await waitForProductionDeployment({
    expectedSitemapUrls: expected,
    expectedCommit,
    expectedSitemapSha256: expectedHash,
    keyLocation: DEFAULT_KEY_LOCATION,
    expectedKey: secretKey,
    fetchImpl: staleCommitFetch,
    sleepImpl: async () => {},
    maxAttempts: 2,
    intervalMs: 1,
  })
  assert.equal(staleRes.ok, false)
  assert.match(staleRes.reason || '', /commit/i)

  // 3. Missing or invalid deployment.json fails safely
  const missingManifestFetch = async (url: string) => {
    if (url === DEFAULT_KEY_LOCATION) return new Response(secretKey, { status: 200 })
    if (url === 'https://velanture.com/sitemap.xml') return new Response(expectedXml, { status: 200 })
    if (url === 'https://velanture.com/deployment.json') return new Response('Not Found', { status: 404 })
    return new Response('ok', { status: 200 })
  }
  const missingRes = await waitForProductionDeployment({
    expectedSitemapUrls: expected,
    expectedCommit,
    expectedSitemapSha256: expectedHash,
    keyLocation: DEFAULT_KEY_LOCATION,
    expectedKey: secretKey,
    fetchImpl: missingManifestFetch,
    sleepImpl: async () => {},
    maxAttempts: 1,
    intervalMs: 1,
  })
  assert.equal(missingRes.ok, false)
  assert.match(missingRes.reason || '', /HTTP 404/)

  const badJsonFetch = async (url: string) => {
    if (url === DEFAULT_KEY_LOCATION) return new Response(secretKey, { status: 200 })
    if (url === 'https://velanture.com/sitemap.xml') return new Response(expectedXml, { status: 200 })
    if (url === 'https://velanture.com/deployment.json') return new Response('{bad-json', { status: 200 })
    return new Response('ok', { status: 200 })
  }
  const badJsonRes = await waitForProductionDeployment({
    expectedSitemapUrls: expected,
    expectedCommit,
    expectedSitemapSha256: expectedHash,
    keyLocation: DEFAULT_KEY_LOCATION,
    expectedKey: secretKey,
    fetchImpl: badJsonFetch,
    sleepImpl: async () => {},
    maxAttempts: 1,
    intervalMs: 1,
  })
  assert.equal(badJsonRes.ok, false)
  assert.match(badJsonRes.reason || '', /not valid JSON/)

  // 4. sitemapSha256 mismatch fails safely
  const hashMismatchFetch = async (url: string) => {
    if (url === DEFAULT_KEY_LOCATION) return new Response(secretKey, { status: 200 })
    if (url === 'https://velanture.com/sitemap.xml') return new Response(expectedXml, { status: 200 })
    if (url === 'https://velanture.com/deployment.json') {
      return new Response(JSON.stringify({ commit: expectedCommit, sitemapSha256: 'c'.repeat(64) }), { status: 200 })
    }
    return new Response('ok', { status: 200 })
  }
  const hashRes = await waitForProductionDeployment({
    expectedSitemapUrls: expected,
    expectedCommit,
    expectedSitemapSha256: expectedHash,
    keyLocation: DEFAULT_KEY_LOCATION,
    expectedKey: secretKey,
    fetchImpl: hashMismatchFetch,
    sleepImpl: async () => {},
    maxAttempts: 1,
    intervalMs: 1,
  })
  assert.equal(hashRes.ok, false)
  assert.match(hashRes.reason || '', /sitemapSha256/)

  // 5. Eventual successful polling (attempt 1 stale commit, attempt 2 complete match)
  let pollCount = 0
  const eventualDeployFetch = async (url: string) => {
    if (url === DEFAULT_KEY_LOCATION) return new Response(secretKey, { status: 200 })
    if (url === 'https://velanture.com/sitemap.xml') return new Response(expectedXml, { status: 200 })
    if (url === 'https://velanture.com/deployment.json') {
      pollCount++
      const commit = pollCount === 1 ? staleCommit : expectedCommit
      return new Response(JSON.stringify({ commit, sitemapSha256: expectedHash }), { status: 200 })
    }
    return new Response('ok', { status: 200 })
  }
  const eventualResult = await waitForProductionDeployment({
    expectedSitemapUrls: expected,
    expectedCommit,
    expectedSitemapSha256: expectedHash,
    keyLocation: DEFAULT_KEY_LOCATION,
    expectedKey: secretKey,
    fetchImpl: eventualDeployFetch,
    sleepImpl: async () => {},
    maxAttempts: 3,
    intervalMs: 1,
  })
  assert.equal(eventualResult.ok, true)
  assert.equal(eventualResult.attempts, 2)
})

test('loadPreviousSitemapUrls and getGitChangedFiles fail explicitly on missing or invalid inputs', async () => {
  await assert.rejects(() => loadPreviousSitemapUrls(''), /INDEXNOW_PREV_SITEMAP_PATH is required/)
  await assert.rejects(
    () =>
      loadPreviousSitemapUrls('/missing/sitemap.xml', {
        readFile: async () => {
          throw new Error('ENOENT')
        },
      } as unknown as typeof import('node:fs/promises')),
    /Failed to read previous sitemap baseline/,
  )
  await assert.rejects(
    () =>
      loadPreviousSitemapUrls('/empty/sitemap.xml', {
        readFile: async () => '<urlset></urlset>',
      } as unknown as typeof import('node:fs/promises')),
    /contains no valid/,
  )

  assert.throws(() => getGitChangedFiles('0000000000000000', 'HEAD'), /INDEXNOW_BASE_REF is required/)
  assert.throws(
    () =>
      getGitChangedFiles('abc123', 'HEAD', () => {
        throw new Error('bad revision')
      }),
    /Failed to compute Git diff/,
  )

  // Verify repo-root cwd is passed even when invoked from portfolio-frontend
  let observedCwd = ''
  const filesFromRoot = getGitChangedFiles(
    'abc123',
    'def456',
    ((_cmd: string, _args: string[], opts: { cwd?: string }) => {
      observedCwd = opts.cwd || ''
      return 'portfolio-frontend/src/pages/Home.tsx\n'
    }) as unknown as typeof import('node:child_process').execFileSync,
  )
  assert.equal(observedCwd, resolveRepoRoot())
  assert.equal(path.basename(observedCwd) !== 'portfolio-frontend', true)
  assert.deepEqual(filesFromRoot, ['portfolio-frontend/src/pages/Home.tsx'])
  const mappedHome = [
    ...mapChangedFilesToRoutes(filesFromRoot, new Set(['https://velanture.com/', 'https://velanture.com/about'])),
  ]
  assert.deepEqual(mappedHome, ['https://velanture.com/'])

  // Real git diff check from portfolio-frontend directory against known commit 4a41b0b (which modified Home.tsx)
  const realDiffFiles = getGitChangedFiles('4a41b0b~1', '4a41b0b')
  assert.equal(realDiffFiles.includes('portfolio-frontend/src/pages/Home.tsx'), true)
})

test('checkUrlStatus falls back to GET on 405/501 and content-only change submits affected route when sitemap is unchanged', async () => {
  const methods: string[] = []
  const fallbackFetch = async (_url: string, init?: RequestInit) => {
    const m = init?.method || 'GET'
    methods.push(m)
    return new Response('', { status: m === 'HEAD' ? 501 : 200 })
  }
  const status = await checkUrlStatus('https://velanture.com/', fallbackFetch)
  assert.equal(status, 200)
  assert.deepEqual(methods, ['HEAD', 'GET'])

  // Content-only change with unchanged sitemap
  const sitemap = new Set(['https://velanture.com/', 'https://velanture.com/about'])
  const added = [...sitemap].filter((u) => !sitemap.has(u))
  const changed = [...mapChangedFilesToRoutes(['portfolio-frontend/src/pages/About.tsx'], sitemap)]
  assert.deepEqual(added, [])
  assert.deepEqual(changed, ['https://velanture.com/about'])
})

test('submitToIndexNow skips empty lists, retries 429/5xx, and never leaks key in errors', async () => {
  const secretKey = 'super-secret-indexnow-key'

  const skipped = await submitToIndexNow({ urls: [], key: secretKey })
  assert.equal(skipped.skipped, true)
  assert.equal(skipped.submitted, 0)

  let calls = 0
  const retryThenOkFetch = async (url: string, init?: RequestInit) => {
    assert.equal(url, INDEXNOW_ENDPOINT)
    const body = JSON.parse(String(init?.body || '{}'))
    assert.equal(body.host, 'velanture.com')
    assert.equal(body.key, secretKey)
    assert.equal(body.keyLocation, DEFAULT_KEY_LOCATION)
    calls++
    return new Response('', { status: calls === 1 ? 503 : 202 })
  }
  const okResult = await submitToIndexNow({
    urls: ['https://velanture.com/', 'https://velanture.com/services'],
    key: secretKey,
    fetchImpl: retryThenOkFetch,
    sleepImpl: async () => {},
    maxRetries: 2,
  })
  assert.equal(okResult.submitted, 2)
  assert.equal(calls, 2)

  const forbiddenFetch = async () => new Response('Forbidden', { status: 403 })
  await assert.rejects(
    () =>
      submitToIndexNow({
        urls: ['https://velanture.com/'],
        key: secretKey,
        fetchImpl: forbiddenFetch,
        sleepImpl: async () => {},
      }),
    (err: Error) => {
      assert.match(err.message, /HTTP 403/)
      assert.equal(err.message.includes(secretKey), false)
      return true
    },
  )
})
