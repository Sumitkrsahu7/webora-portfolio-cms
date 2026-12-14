import type { Project } from './types'

/**
 * Velanture client projects & case studies.
 */
export const projects: Project[] = [
  {
    id: 'Nova_Petzlife',
    slug: 'pet-ecommerce-shop',
    projectName: 'Nova_Petzlife',
    category: 'E-Commerce Website',
    shortDescription:
      'Full-stack pet e-commerce storefront with categorized pet care products, cart & checkout flow, and MySQL-backed inventory.',
    detailedDescription:
      'Built Nova_Petzlife as a fast, mobile-first pet e-commerce platform using Next.js, React, and MySQL—featuring structured product categories, search and filtering, and streamlined order management.',
    coverImage: '/images/project-pet-ecommerce.jpg',
    gallery: [],
    technologies: ['Next.js', 'React', 'MySQL', 'TypeScript', 'REST APIs'],
    projectType: 'E-Commerce Website',
    clientName: 'Nova Petzlife',
    roleSummary: 'Full-Stack Architecture, E-Commerce UI & MySQL Integration',
    problemStatement:
      'Pet owners needed a fast, organized online store to browse food, accessories, and care essentials without slow pages or confusing navigation.',
    solutionSummary:
      'Engineered a Next.js + React storefront backed by a relational MySQL catalog with quick category filtering, responsive product cards, and direct order workflows.',
    outcomeMetrics: 'Fast mobile catalog browsing with structured MySQL product & order management.',
    featured: true,
    displayOrder: 1,
    published: true,
    seoTitle: 'Nova_Petzlife Pet E-Commerce Shop — Velanture',
    seoDescription:
      'Pet e-commerce website built by Velanture using Next.js, React, and MySQL for fast mobile shopping and inventory management.',
  },
  {
    id: 'proj-event-management',
    slug: 'event-management-platform',
    projectName: 'Event Management Platform',
    category: 'Custom WebSite',
    shortDescription:
      'End-to-end event planning and booking website with package showcases, inquiry routing, and schedule coordination.',
    detailedDescription:
      'Designed and engineered an event management web platform enabling clients to explore wedding, corporate, and private event packages, view past setups, and submit structured booking requests.',
    coverImage: '/images/project-event-management.jpg',
    gallery: [],
    technologies: ['React', 'Next.js', 'TypeScript', 'MySQL', 'Tailwind CSS'],
    projectType: 'Event Management Web App',
    clientName: 'Event Management Client',
    roleSummary: 'UI/UX Design, Booking Flow & Full-Stack Engineering',
    problemStatement:
      'Event inquiries were scattered across phone calls and messages without clear package details, date availability, or budget context.',
    solutionSummary:
      'Delivered a structured event showcase with curated service tiers, interactive inquiry forms, and instant WhatsApp & email lead routing.',
    outcomeMetrics: 'Centralized event inquiries with pre-qualified dates, guest counts, and package tiers.',
    featured: true,
    displayOrder: 2,
    published: true,
    seoTitle: 'Event Management Platform — Velanture',
    seoDescription:
      'Custom event management website and booking platform built by Velanture with React, Next.js, and MySQL.',
  },
  {
    id: 'proj-cake-shop',
    slug: 'artisan-cake-shop',
    projectName: 'Artisan Cake & Bakery Shop',
    category: 'Website Development',
    shortDescription:
      'Mobile-first bakery & custom cake storefront with flavor/weight selection, occasion galleries, and direct order placement.',
    detailedDescription:
      'Crafted an online storefront for a custom cake and bakery brand—highlighting signature cakes, custom occasion orders, transparent pricing by weight, and one-tap mobile ordering.',
    coverImage: '/images/project-cake-shop.jpg',
    gallery: [],
    technologies: ['React', 'TypeScript', 'Vite', 'REST APIs', 'Cloudinary'],
    projectType: 'Bakery E-Commerce Storefront',
    clientName: 'Artisan Cake Shop',
    roleSummary: 'Storefront Design, Product Filtering & Mobile Ordering UX',
    problemStatement:
      'Customers struggled to compare cake flavors, weights, and custom designs over chat before placing an order.',
    solutionSummary:
      'Built a visual cake catalog with occasion filters, weight-based pricing clarity, and frictionless WhatsApp & web order checkout.',
    outcomeMetrics: 'Faster custom cake ordering with clear flavor, weight, and delivery slot selection.',
    featured: true,
    displayOrder: 3,
    published: true,
    seoTitle: 'Artisan Cake & Bakery Shop — Velanture',
    seoDescription:
      'Mobile-first cake shop and bakery e-commerce website built by Velanture for custom orders and catalog browsing.',
  },
]
