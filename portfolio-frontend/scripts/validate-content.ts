import {
  COMPANY_INFO,
  SITE_CONFIG,
  capabilities,
  companyMilestones,
  faqs,
  pricingPackages,
  processSteps,
  projects,
  servicePolicies,
  services,
  teamMembers,
  testimonials,
} from '../src/content/index.ts'
import { isSafeExternalUrl } from '../src/utils.ts'

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const errors: string[] = []

function report(file: string, recordId: string, msg: string) {
  errors.push(`[${file}] (${recordId}): ${msg}`)
}

function checkUniqueIds<T extends { id: string }>(file: string, items: T[]) {
  const seen = new Set<string>()
  for (const item of items) {
    if (!item.id || !item.id.trim()) {
      report(file, '<missing-id>', 'id is required')
      continue
    }
    if (seen.has(item.id)) {
      report(file, item.id, `duplicate id "${item.id}"`)
    }
    seen.add(item.id)
  }
}

function checkDisplayOrders<T extends { id: string; displayOrder: number }>(file: string, items: T[]) {
  for (const item of items) {
    if (!Number.isInteger(item.displayOrder) || item.displayOrder < 0) {
      report(file, item.id, `invalid displayOrder (${String(item.displayOrder)})`)
    }
  }
}

function checkOptionalUrl(file: string, id: string, field: string, value?: string) {
  if (!value || !value.trim()) return
  if (value.includes('/api/public/uploads')) {
    report(file, id, `${field} references removed backend upload path: ${value}`)
    return
  }
  if (!isSafeExternalUrl(value, true)) {
    report(file, id, `${field} has invalid URL format: ${value}`)
  }
}

// 1. Validate site-config.ts
if (!SITE_CONFIG.companyName.trim()) report('site-config.ts', 'SITE_CONFIG', 'companyName is required')
if (!SITE_CONFIG.contactEmail.includes('@')) report('site-config.ts', 'SITE_CONFIG', 'contactEmail is invalid')
if (!/^\d{7,15}$/.test(SITE_CONFIG.whatsappNumber)) {
  report('site-config.ts', 'SITE_CONFIG', 'whatsappNumber must contain 7-15 digits with country code only')
}
checkOptionalUrl('site-config.ts', 'SITE_CONFIG', 'websiteUrl', SITE_CONFIG.websiteUrl)
checkOptionalUrl('site-config.ts', 'SITE_CONFIG', 'logoUrl', SITE_CONFIG.logoUrl)
checkOptionalUrl('site-config.ts', 'SITE_CONFIG', 'socialLinks.github', SITE_CONFIG.socialLinks.github)
checkOptionalUrl('site-config.ts', 'SITE_CONFIG', 'socialLinks.linkedin', SITE_CONFIG.socialLinks.linkedin)
checkOptionalUrl('site-config.ts', 'SITE_CONFIG', 'socialLinks.website', SITE_CONFIG.socialLinks.website)

// 2. Validate company.ts
if (!COMPANY_INFO.headline.trim() || !COMPANY_INFO.story.trim()) {
  report('company.ts', 'COMPANY_INFO', 'headline and story are required')
}

// 3. Validate services.ts
checkUniqueIds('services.ts', services)
checkDisplayOrders('services.ts', services)
const serviceSlugs = new Set<string>()
for (const svc of services) {
  if (!svc.title.trim()) report('services.ts', svc.id, 'title is required')
  if (!svc.shortDescription.trim() || !svc.fullDescription.trim()) {
    report('services.ts', svc.id, 'shortDescription and fullDescription are required')
  }
  if (!SLUG_RE.test(svc.slug)) report('services.ts', svc.id, `invalid slug "${svc.slug}"`)
  if (serviceSlugs.has(svc.slug)) report('services.ts', svc.id, `duplicate slug "${svc.slug}"`)
  serviceSlugs.add(svc.slug)
  if (!svc.seoTitle.trim() || !svc.seoDescription.trim()) {
    report('services.ts', svc.id, 'seoTitle and seoDescription are required')
  }
  checkOptionalUrl('services.ts', svc.id, 'coverImage', svc.coverImage)
}

// 4. Validate projects.ts
checkUniqueIds('projects.ts', projects)
checkDisplayOrders('projects.ts', projects)
const projectSlugs = new Set<string>()
for (const proj of projects) {
  if (!proj.projectName.trim()) report('projects.ts', proj.id, 'projectName is required')
  if (!proj.shortDescription.trim()) report('projects.ts', proj.id, 'shortDescription is required')
  if (!SLUG_RE.test(proj.slug)) report('projects.ts', proj.id, `invalid slug "${proj.slug}"`)
  if (projectSlugs.has(proj.slug)) report('projects.ts', proj.id, `duplicate slug "${proj.slug}"`)
  projectSlugs.add(proj.slug)
  if (proj.published && (!proj.seoTitle.trim() || !proj.seoDescription.trim())) {
    report('projects.ts', proj.id, 'published project requires seoTitle and seoDescription')
  }
  if (proj.gallery.length > 10) {
    report('projects.ts', proj.id, `gallery exceeds maximum of 10 images (${proj.gallery.length})`)
  }
  checkOptionalUrl('projects.ts', proj.id, 'coverImage', proj.coverImage)
  checkOptionalUrl('projects.ts', proj.id, 'externalUrl', proj.externalUrl)
  checkOptionalUrl('projects.ts', proj.id, 'githubUrl', proj.githubUrl)
  for (const img of proj.gallery) {
    if (!img.imageUrl || !img.imageUrl.trim()) {
      report('projects.ts', proj.id, `gallery item ${img.id} missing imageUrl`)
    } else {
      checkOptionalUrl('projects.ts', proj.id, `gallery[${img.id}].imageUrl`, img.imageUrl)
    }
  }
}

// 5. Validate team.ts (empty allowed)
checkUniqueIds('team.ts', teamMembers)
checkDisplayOrders('team.ts', teamMembers)
for (const member of teamMembers) {
  if (!member.name.trim() || !member.designation.trim() || !member.shortBio.trim()) {
    report('team.ts', member.id, 'name, designation, and shortBio are required')
  }
  checkOptionalUrl('team.ts', member.id, 'image', member.image)
  checkOptionalUrl('team.ts', member.id, 'socialLinks.github', member.socialLinks?.github)
  checkOptionalUrl('team.ts', member.id, 'socialLinks.linkedin', member.socialLinks?.linkedin)
  checkOptionalUrl('team.ts', member.id, 'socialLinks.website', member.socialLinks?.website)
}

// 6. Validate testimonials.ts (empty allowed)
checkUniqueIds('testimonials.ts', testimonials)
checkDisplayOrders('testimonials.ts', testimonials)
for (const item of testimonials) {
  if (!item.name.trim()) report('testimonials.ts', item.id, 'name is required')
  checkOptionalUrl('testimonials.ts', item.id, 'avatarUrl', item.avatarUrl)
  checkOptionalUrl('testimonials.ts', item.id, 'videoUrl', item.videoUrl)
  checkOptionalUrl('testimonials.ts', item.id, 'thumbnailUrl', item.thumbnailUrl)
}

// 7. Validate pricing.ts, process.ts, faqs.ts, experience.ts, skills.ts
checkUniqueIds('pricing.ts (packages)', pricingPackages)
checkDisplayOrders('pricing.ts (packages)', pricingPackages)
checkUniqueIds('pricing.ts (policies)', servicePolicies)
checkDisplayOrders('pricing.ts (policies)', servicePolicies)
checkUniqueIds('process.ts', processSteps)
for (const step of processSteps) {
  if (!Number.isInteger(step.stepNumber) || step.stepNumber < 1) {
    report('process.ts', step.id, `invalid stepNumber (${step.stepNumber})`)
  }
  if (!step.title.trim() || !step.description.trim()) {
    report('process.ts', step.id, 'title and description are required')
  }
}
checkUniqueIds('faqs.ts', faqs)
checkDisplayOrders('faqs.ts', faqs)
for (const faq of faqs) {
  if (!faq.question.trim() || !faq.answer.trim()) {
    report('faqs.ts', faq.id, 'question and answer are required')
  }
}
checkUniqueIds('experience.ts', companyMilestones)
checkDisplayOrders('experience.ts', companyMilestones)
checkUniqueIds('skills.ts', capabilities)
checkDisplayOrders('skills.ts', capabilities)

if (errors.length > 0) {
  console.error('Content validation failed with the following errors:')
  for (const err of errors) {
    console.error(`  - ${err}`)
  }
  process.exit(1)
}

console.log(
  `Content validation passed: ${services.length} services, ${projects.length} projects, ${teamMembers.length} team members, ${faqs.length} FAQs, ${pricingPackages.length} pricing packages.`,
)
