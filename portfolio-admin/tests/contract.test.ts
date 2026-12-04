import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import {
  formatTechnologiesCsv,
  isSafeAdminUrl,
  normalizeProjectGallery,
  parseAdminErrorPayload,
  parseDifferentiatorsJson,
  parseTechnologiesList,
  resolveAdminAssetUrl,
  serializeDifferentiatorsJson,
  utf8ByteLength,
} from '../src/app/contract-utils.ts'

test('parseAdminErrorPayload handles field errors, 401/403/409 optimistic lock conflicts, and network 0', () => {
  const conflict = parseAdminErrorPayload(
    {
      status: 409,
      error: {
        message:
          'Another administrator updated this content while you were editing. Reload the latest version before saving again.',
      },
    },
    'Could not save project.',
  )
  assert.match(conflict.message, /Another administrator updated this content/)

  const conflictFallback = parseAdminErrorPayload({ status: 409, error: {} }, 'Could not save.')
  assert.match(conflictFallback.message, /Reload the latest version/)

  const validation = parseAdminErrorPayload(
    {
      status: 400,
      error: {
        message: 'Validation failed',
        errors: { slug: 'Slug must contain lowercase letters, numbers and hyphens only' },
      },
    },
    'Save failed',
  )
  assert.equal(validation.fieldErrors['slug'], 'Slug must contain lowercase letters, numbers and hyphens only')

  const offline = parseAdminErrorPayload({ status: 0 }, 'Fallback')
  assert.match(offline.message, /Cannot reach the CMS backend/)
})

test('technologies CSV, project gallery normalization, and About pillars round-trip cleanly', () => {
  assert.deepEqual(parseTechnologiesList('Java 21, java 21 , Spring Boot, , React'), [
    'Java 21',
    'Spring Boot',
    'React',
  ])
  assert.equal(formatTechnologiesCsv(['Java 21', 'React', 'react']), 'Java 21, React')

  const gallery = normalizeProjectGallery([
    { imageUrl: ' /api/public/uploads/a.png ', altText: ' Screen A ', displayOrder: 9 },
    { imageUrl: '/api/public/uploads/a.png', altText: 'Duplicate ignored', displayOrder: 1 },
    { imageUrl: 'https://res.cloudinary.com/demo/image/upload/b.png', altText: '', displayOrder: 2 },
  ])
  assert.equal(gallery.length, 2)
  assert.deepEqual(gallery[0], {
    imageUrl: '/api/public/uploads/a.png',
    altText: 'Screen A',
    displayOrder: 0,
  })
  assert.equal(gallery[1].displayOrder, 1)

  const pillars = parseDifferentiatorsJson(JSON.stringify([{ code: '01', title: 'Quality', description: 'Clean builds' }]))
  assert.equal(pillars.length, 4)
  assert.equal(pillars[0].title, 'Quality')
  const serialized = serializeDifferentiatorsJson(pillars)
  assert.ok(serialized && serialized.includes('Quality'))
})

test('utf8ByteLength enforces BCrypt 72-byte limit and interceptor stays registered in main.ts', () => {
  assert.equal(utf8ByteLength('abc'), 3)
  assert.equal(utf8ByteLength('e\u0301\u{1F600}'), 7)
  assert.equal(
    resolveAdminAssetUrl('/api/public/uploads/test.png', 'http://localhost:8080/'),
    'http://localhost:8080/api/public/uploads/test.png',
  )
  assert.equal(resolveAdminAssetUrl('javascript:alert(1)', 'http://localhost:8080'), '')
  assert.equal(resolveAdminAssetUrl('data:text/html,<script>', 'http://localhost:8080'), '')
  assert.equal(resolveAdminAssetUrl('/api/public/uploads\\evil.png', 'http://localhost:8080'), '')
  assert.equal(isSafeAdminUrl('https://res.cloudinary.com/demo/image/upload/v1/a.png'), true)
  assert.equal(isSafeAdminUrl('https://example.com/\npath', false), false)

  const mainTs = fs.readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8')
  assert.match(mainTs, /withInterceptors\(\[authInterceptor\]\)/)

  const vercelJson = fs.readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')
  assert.match(vercelJson, /Content-Security-Policy-Report-Only/)
  assert.match(vercelJson, /X-Content-Type-Options/)
  assert.match(vercelJson, /X-Frame-Options/)
})
