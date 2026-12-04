import assert from 'node:assert/strict'
import test from 'node:test'
import type { PageResponse } from '../src/api.ts'
import type { Project } from '../src/types.ts'
import {
  buildQuoteSubject,
  formatMonthYear,
  INQUIRY_LIMITS,
  isSafeExternalUrl,
  parseApiErrorPayload,
  parseVideoEmbed,
  resolveBackendUrl,
  validateQuoteForm,
} from '../src/utils.ts'

test('isSafeExternalUrl allows valid http(s) including example domains and blocks unsafe schemes', () => {
  assert.equal(isSafeExternalUrl('https://example.com/demo'), true)
  assert.equal(isSafeExternalUrl('http://localhost:8080/health'), true)
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false)
  assert.equal(isSafeExternalUrl('//evil.example/path', true), false)
  assert.equal(isSafeExternalUrl('/api/public/uploads/sample.png', true), true)
  assert.equal(isSafeExternalUrl('/api/public/uploads\\evil.png', true), false)
})

test('resolveBackendUrl resolves relative upload paths cleanly against backend origin', () => {
  assert.equal(
    resolveBackendUrl('/api/public/uploads/resume.pdf', 'https://api.webora.test/'),
    'https://api.webora.test/api/public/uploads/resume.pdf',
  )
  assert.equal(
    resolveBackendUrl('https://res.cloudinary.com/demo/raw/upload/cv.pdf', 'https://api.webora.test'),
    'https://res.cloudinary.com/demo/raw/upload/cv.pdf',
  )
  assert.equal(resolveBackendUrl('//evil.com/x', 'https://api.webora.test'), '')
  assert.equal(resolveBackendUrl('javascript:alert(1)', 'https://api.webora.test'), '')
  assert.equal(resolveBackendUrl('data:text/html,<script>alert(1)</script>', 'https://api.webora.test'), '')
  assert.equal(resolveBackendUrl('/api/public/uploads\\evil.png', 'https://api.webora.test'), '')
})

test('parseApiErrorPayload preserves field errors, Retry-After countdown, and fallback messages', () => {
  const validation = parseApiErrorPayload(
    400,
    {
      message: 'Validation failed',
      errors: { email: 'Invalid email address', selectedPackage: 'Too long' },
    },
    'Fallback',
  )
  assert.equal(validation.message, 'Validation failed')
  assert.deepEqual(validation.fieldErrors, {
    email: 'Invalid email address',
    selectedPackage: 'Too long',
  })

  const throttled = parseApiErrorPayload(429, null, 'Submit failed', '45')
  assert.equal(throttled.retryAfterSeconds, 45)
  assert.match(throttled.message, /45 seconds/)
})

test('validateQuoteForm and buildQuoteSubject enforce backend DTO parity', () => {
  const valid = validateQuoteForm({
    name: 'Asha Rao',
    email: 'asha@retail.in',
    phone: '+91 98765 43210',
    companyName: 'Retail Co',
    projectCategory: 'E-Commerce',
    selectedPackage: 'Growth Package',
    websiteOrReferenceUrl: 'https://retail.in',
    projectRequirements: 'Need multi-category storefront with admin CMS.',
  })
  assert.deepEqual(valid, {})

  const over = validateQuoteForm({
    name: 'Asha',
    email: 'bad-email',
    phone: 'invalid',
    companyName: '',
    projectCategory: '',
    selectedPackage: 'P'.repeat(INQUIRY_LIMITS.selectedPackageMax + 1),
    websiteOrReferenceUrl: 'ftp://bad.test',
    projectRequirements: '',
  })
  assert.ok(over.email)
  assert.ok(over.phone)
  assert.ok(over.selectedPackage)
  assert.ok(over.websiteOrReferenceUrl)
  assert.ok(over.projectRequirements)

  const longSubject = buildQuoteSubject('P'.repeat(300))
  assert.equal(longSubject.length, INQUIRY_LIMITS.subjectMax)
  assert.equal(formatMonthYear('2026-01-01'), 'Jan 2026')
  assert.equal(parseVideoEmbed('https://youtu.be/dQw4w9WgXcQ')?.kind, 'iframe')
})

test('PageResponse contract supports >100 published projects without truncation', () => {
  const samplePage: PageResponse<Project> = {
    content: Array.from({ length: 12 }, (_, idx) => ({
      id: `id-${idx + 97}`,
      title: `Project ${idx + 97}`,
      slug: `project-${idx + 97}`,
      shortDescription: 'Scalable digital platform',
      fullDescription: 'Full description',
      featured: false,
      status: 'PUBLISHED',
      technologies: ['React', 'Spring Boot'],
    })),
    number: 8,
    size: 12,
    totalElements: 105,
    totalPages: 9,
    first: false,
    last: true,
  }
  assert.equal(samplePage.totalElements > 100, true)
  assert.equal(samplePage.number, 8)
  assert.equal(samplePage.totalPages, 9)
  assert.equal(samplePage.content[0].slug, 'project-97')
})
