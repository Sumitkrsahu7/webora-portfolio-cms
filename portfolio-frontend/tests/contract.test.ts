import assert from 'node:assert/strict'
import test from 'node:test'
import {
  SITE_CONFIG,
  getPublishedFaqs,
  getPublishedPricingPackages,
  getPublishedProjectsPaged,
  getPublishedServicePolicies,
  getPublishedServices,
  getServiceBySlug,
} from '../src/content/index.ts'
import { assetUrl, formatMonthYear, isSafeExternalUrl, parseVideoEmbed } from '../src/utils.ts'
import {
  buildEmailUrl,
  buildWhatsAppUrl,
  getProjectDiscussionWhatsAppMessage,
  getServiceWhatsAppMessage,
} from '../src/utils/contact.ts'

test('isSafeExternalUrl allows valid http(s)/relative assets and blocks unsafe schemes', () => {
  assert.equal(isSafeExternalUrl('https://example.com/demo'), true)
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false)
  assert.equal(isSafeExternalUrl('//evil.example/path', true), false)
  assert.equal(isSafeExternalUrl('/images/sample.png', true), true)
  assert.equal(isSafeExternalUrl('/api/public/uploads\\evil.png', true), false)
})

test('assetUrl optimizes Cloudinary URLs, preserves local static assets, and rejects backend uploads', () => {
  assert.equal(
    assetUrl('https://res.cloudinary.com/demo/image/upload/v1/sample.png', 760),
    'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_760,c_limit/v1/sample.png',
  )
  assert.equal(assetUrl('/images/hero.png', 760), '/images/hero.png')
  assert.equal(assetUrl('/api/public/uploads/old.png', 760), '')
  assert.equal(assetUrl('javascript:alert(1)', 760), '')
})

test('buildWhatsAppUrl, buildEmailUrl, and SITE_CONFIG contact details are configured for Velanture', () => {
  assert.equal(SITE_CONFIG.companyName, 'Velanture')
  assert.equal(SITE_CONFIG.contactEmail, 'velanture@gmail.com')
  assert.equal(SITE_CONFIG.whatsappNumber, '918921787873')
  assert.equal(SITE_CONFIG.whatsappDisplay, '89217 87873')
  assert.equal(SITE_CONFIG.secondaryPhone, '7631699493')
  assert.equal(SITE_CONFIG.secondaryPhoneHref, 'tel:+917631699493')

  const wa = buildWhatsAppUrl(getServiceWhatsAppMessage('Website Development'))
  assert.match(wa, /^https:\/\/wa\.me\/918921787873\?text=/)
  assert.match(decodeURIComponent(wa), /Website Development/)

  const genericWa = buildWhatsAppUrl(getProjectDiscussionWhatsAppMessage())
  assert.match(genericWa, /^https:\/\/wa\.me\/918921787873\?text=/)

  const mail = buildEmailUrl('Website Enquiry', 'Hello Velanture team')
  assert.ok(mail.startsWith('mailto:velanture@gmail.com?'))
  assert.match(mail, /subject=Website%20Enquiry/)
  assert.match(mail, /body=Hello%20Velanture%20team/)
})

test('content selectors return published services, pricing, policies, FAQs, and paged projects', () => {
  const services = getPublishedServices()
  assert.ok(services.length >= 4)
  const first = services[0]
  assert.equal(getServiceBySlug(first.slug)?.id, first.id)

  const packages = getPublishedPricingPackages()
  assert.ok(packages.length >= 3)

  const policies = getPublishedServicePolicies()
  assert.ok(policies.length >= 2)

  const faqs = getPublishedFaqs()
  assert.ok(faqs.length >= 4)

  const paged = getPublishedProjectsPaged({ page: 0, size: 12 })
  assert.equal(paged.size, 12)
  assert.ok(Array.isArray(paged.content))
})

test('parseVideoEmbed and formatMonthYear handle valid and invalid inputs safely', () => {
  const yt = parseVideoEmbed('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
  assert.equal(yt?.kind, 'iframe')
  assert.equal(parseVideoEmbed('javascript:alert(1)'), null)
  assert.equal(formatMonthYear('2025-03-15'), 'Mar 2025')
})
