import type { Testimonial } from './types'

/**
 * Store verified client testimonials only.
 * Sections gracefully stay hidden while this list has no published entries.
 */
export const testimonials: Testimonial[] = []
