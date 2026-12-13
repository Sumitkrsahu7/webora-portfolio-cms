import type { Testimonial } from './types'

/**
 * Sample client testimonials — replace with genuine verified client feedback before final launch.
 */
export const testimonials: Testimonial[] = [
  {
    id: 'test-sample-1',
    name: 'Sample Client One',
    role: 'Founder',
    company: 'Sample Business (Replace Later)',
    projectTitle: 'Business Website',
    content:
      'Sample review: The Velanture team communicated clearly at every milestone and delivered a fast mobile-friendly website right on schedule.',
    mediaType: 'WRITTEN',
    displayOrder: 1,
    published: true,
  },
  {
    id: 'test-sample-2',
    name: 'Sample Client Two',
    role: 'Operations Lead',
    company: 'Sample Retail Co (Replace Later)',
    projectTitle: 'Online Storefront',
    content:
      'Sample review: Clean design, transparent INR pricing, and responsive 45-day post-launch support whenever we needed quick adjustments.',
    mediaType: 'WRITTEN',
    displayOrder: 2,
    published: true,
  },
]
