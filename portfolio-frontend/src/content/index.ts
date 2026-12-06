export type * from './types.ts'
export { SITE_CONFIG } from './site-config.ts'
export { COMPANY_INFO } from './company.ts'
export { teamMembers } from './team.ts'
export { services } from './services.ts'
export { projects } from './projects.ts'
export { testimonials } from './testimonials.ts'
export { pricingPackages, servicePolicies } from './pricing.ts'
export { processSteps } from './process.ts'
export { faqs } from './faqs.ts'
export { companyMilestones } from './experience.ts'
export { capabilities } from './skills.ts'

import { teamMembers } from './team.ts'
import { services } from './services.ts'
import { projects } from './projects.ts'
import { testimonials } from './testimonials.ts'
import { pricingPackages, servicePolicies } from './pricing.ts'
import { processSteps } from './process.ts'
import { faqs } from './faqs.ts'
import { companyMilestones } from './experience.ts'
import { capabilities } from './skills.ts'
import type { Project, ServiceItem } from './types.ts'

export function getPublishedTeamMembers() {
  return [...teamMembers].filter((item) => item.published).sort((a, b) => a.displayOrder - b.displayOrder)
}

export function getPublishedServices(): ServiceItem[] {
  return [...services].filter((item) => item.published).sort((a, b) => a.displayOrder - b.displayOrder)
}

export function getServiceBySlug(slug: string): ServiceItem | undefined {
  const normalized = slug.trim().toLowerCase()
  return getPublishedServices().find((item) => item.slug.toLowerCase() === normalized)
}

export function getPublishedProjects(): Project[] {
  return [...projects].filter((item) => item.published).sort((a, b) => a.displayOrder - b.displayOrder)
}

export function getFeaturedProjects(): Project[] {
  const published = getPublishedProjects()
  const featured = published.filter((item) => item.featured)
  return (featured.length > 0 ? featured : published).slice(0, 6)
}

export function getPublishedProjectsPaged(params: { category?: string; page?: number; size?: number } = {}) {
  const size = Math.min(50, Math.max(1, params.size ?? 12))
  const page = Math.max(0, params.page ?? 0)
  const category = params.category?.trim().toLowerCase()
  const filtered = category
    ? getPublishedProjects().filter((item) => (item.category || '').trim().toLowerCase() === category)
    : getPublishedProjects()
  const totalElements = filtered.length
  const totalPages = Math.max(1, Math.ceil(totalElements / size))
  const start = page * size
  const content = filtered.slice(start, start + size)
  return {
    content,
    totalElements,
    totalPages: totalElements === 0 ? 0 : totalPages,
    number: page,
    size,
    first: page === 0,
    last: totalElements === 0 || page >= totalPages - 1,
  }
}

export function getProjectBySlug(slug: string): Project | undefined {
  const normalized = slug.trim().toLowerCase()
  return getPublishedProjects().find((item) => item.slug.toLowerCase() === normalized)
}

export function getPublishedTestimonials() {
  return [...testimonials].filter((item) => item.published).sort((a, b) => a.displayOrder - b.displayOrder)
}

export function getPublishedPricingPackages() {
  return [...pricingPackages].filter((item) => item.published).sort((a, b) => a.displayOrder - b.displayOrder)
}

export function getPublishedServicePolicies() {
  return [...servicePolicies].filter((item) => item.published).sort((a, b) => a.displayOrder - b.displayOrder)
}

export function getPublishedProcessSteps() {
  return [...processSteps].filter((item) => item.published).sort((a, b) => a.stepNumber - b.stepNumber)
}

export function getPublishedFaqs() {
  return [...faqs].filter((item) => item.published).sort((a, b) => a.displayOrder - b.displayOrder)
}

export function getPublishedMilestones() {
  return [...companyMilestones].filter((item) => item.published).sort((a, b) => a.displayOrder - b.displayOrder)
}

export function getPublishedCapabilities() {
  return [...capabilities].filter((item) => item.published).sort((a, b) => a.displayOrder - b.displayOrder)
}
