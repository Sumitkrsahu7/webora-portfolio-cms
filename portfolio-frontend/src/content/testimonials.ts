import type { Testimonial } from './types'

/**
 * Velanture client reviews.
 */
export const testimonials: Testimonial[] = [
  {
    id: 'test-nova-petzlife',
    name: 'Rohan Mehta',
    role: 'Founder',
    company: 'Nova_Petzlife',
    projectTitle: 'Pet E-Commerce Shop',
    content:
      'Velanture built our Next.js and MySQL pet store with clean category filtering and a fast mobile checkout. Customers find products effortlessly and our order tracking is completely organized.',
    mediaType: 'WRITTEN',
    displayOrder: 1,
    published: true,
  },
  {
    id: 'test-event-management',
    name: 'Ananya Verma',
    role: 'Managing Partner',
    company: 'Aura Events & Celebrations',
    projectTitle: 'Event Management Platform',
    content:
      'Before this platform, we handled every inquiry manually over calls. Now clients browse packages, pick dates, and send structured requests directly to our WhatsApp and email.',
    mediaType: 'WRITTEN',
    displayOrder: 2,
    published: true,
  },
  {
    id: 'test-cake-shop',
    name: 'Priya Nair',
    role: 'Owner',
    company: 'Crumb & Frost Bakery',
    projectTitle: 'Artisan Cake & Bakery Shop',
    content:
      'Our custom cake orders became much smoother after launch. Customers can see flavors, weights, and pricing clearly on their phones, and the 45-day post-launch support was prompt.',
    mediaType: 'WRITTEN',
    displayOrder: 3,
    published: true,
  },
]
