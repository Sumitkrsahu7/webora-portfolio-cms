import type { ServiceItem } from './types'
import { getServiceEducation } from '../data/serviceEducation.ts'

export const services: ServiceItem[] = [
  {
    id: 'svc-website-development',
    slug: 'website-development',
    title: 'Website Development',
    shortDescription:
      'Fast, mobile-responsive business websites structured for credibility, clarity, and direct customer contact.',
    fullDescription:
      'Custom company websites built by Velanture with clean architecture, technical SEO metadata, fast load times, and responsive mobile-first layouts.',
    targetAudience: 'Service companies, startups, local enterprises, and consulting firms.',
    icon: 'globe',
    features: [
      'Responsive mobile-first layout',
      'Structured content architecture & case studies',
      'Technical SEO & speed optimization',
      'Direct WhatsApp & email enquiry workflows',
    ],
    benefits: [
      'A clear, professional first impression that builds immediate trust with visitors',
      'Mobile-first layouts designed for comfortable reading and tapping on phones',
      'Fast static delivery with zero recurring backend server maintenance',
    ],
    deliverables: [
      'Production React storefront or company site',
      'Prerendered SEO routes & sitemap',
      'SSL-ready deployment configuration',
      '45 days post-deploy basic support',
    ],
    technologies: ['React', 'TypeScript', 'Vite', 'HTML5/CSS3'],
    startingPriceLabel: 'Starting ₹4,000',
    deliveryTimeline: '1 - 3 weeks',
    overviewDetails:
      'Designed for organizations that need a credible digital presence without agency bloat. Built around your positioning, services, pricing transparency, and direct customer contact.',
    education: getServiceEducation('Website Development', 'website-development') ?? undefined,
    displayOrder: 1,
    published: true,
    seoTitle: 'Website Development — Velanture',
    seoDescription:
      'Fast, mobile-responsive business websites built by Velanture with clean engineering, technical SEO, and direct WhatsApp and email contact.',
  },
  {
    id: 'svc-ecommerce-store-development',
    slug: 'ecommerce-store-development',
    title: 'E-commerce Store Development',
    shortDescription:
      'Reliable online storefronts with structured product catalogs, order management, and smooth mobile checkout.',
    fullDescription:
      'End-to-end e-commerce web platforms tailored for growing retail brands, D2C sellers, and catalog businesses.',
    targetAudience: 'Retail brands, D2C founders, wholesalers, and specialty merchants.',
    icon: 'layers',
    features: [
      'Structured product catalog & filtering',
      'Shopping cart & guided checkout',
      'Order & inventory workflow integration',
      'Mobile-ready merchandising layout',
    ],
    benefits: [
      'Clear product presentation with categories, imagery, and pricing in one place',
      'Smoother mobile shopping journey from discovery to checkout',
      'Full ownership of your storefront instead of relying solely on marketplaces',
    ],
    deliverables: [
      'Custom storefront & product pages',
      'Payment gateway integration readiness',
      'Catalog & order workflow setup',
      '45 days post-deploy basic support',
    ],
    technologies: ['React', 'TypeScript', 'REST APIs', 'Cloudinary'],
    startingPriceLabel: 'Custom Quote',
    deliveryTimeline: '3 - 6 weeks',
    overviewDetails:
      'Built to make browsing, filtering, and purchasing effortless across mobile and desktop while keeping product and order workflows organized.',
    education: getServiceEducation('E-commerce Store Development', 'ecommerce-store-development') ?? undefined,
    displayOrder: 2,
    published: true,
    seoTitle: 'E-commerce Store Development — Velanture',
    seoDescription:
      'Custom e-commerce storefronts and mobile shopping experiences engineered by Velanture for growing retail and D2C businesses.',
  },
  {
    id: 'svc-custom-web-application',
    slug: 'custom-web-application-development',
    title: 'Custom Web Application Development',
    shortDescription:
      'Tailored web portals, internal dashboards, booking systems, and REST API platforms built to exact workflows.',
    fullDescription:
      'Full-stack software engineering using React, Angular, Java Spring Boot, and SQL Server to automate operations and serve customers.',
    targetAudience: 'Operations teams, SaaS founders, and businesses outgrowing spreadsheets.',
    icon: 'code',
    features: [
      'Role-based authentication & access control',
      'Relational SQL Server database modeling',
      'REST APIs with strict input validation',
      'Reporting dashboards & operational workflows',
    ],
    benefits: [
      'Software tailored to your exact business rules instead of rigid templates',
      'Secure role separation and clean auditability',
      'Long-term codebase maintainability and clear handover documentation',
    ],
    deliverables: [
      'Frontend & admin web portals',
      'Tested backend API & database schema',
      'API documentation & handover',
      '45 days post-deploy basic support',
    ],
    technologies: ['React', 'Angular', 'Java 21', 'Spring Boot', 'SQL Server'],
    startingPriceLabel: 'Custom Quote',
    deliveryTimeline: '4 - 10 weeks',
    overviewDetails:
      'Engineered for companies requiring bespoke business logic, multi-role administration, external integrations, and long-term codebase maintainability.',
    education: getServiceEducation('Custom Web Application Development', 'custom-web-application-development') ?? undefined,
    displayOrder: 3,
    published: true,
    seoTitle: 'Custom Web Application Development — Velanture',
    seoDescription:
      'Custom web applications, portals, and REST API systems engineered by Velanture with React, Angular, Java Spring Boot, and SQL Server.',
  },
  {
    id: 'svc-software-maintenance',
    slug: 'software-maintenance-and-support',
    title: 'Software Maintenance & Support',
    shortDescription:
      'Ongoing bug resolution, performance tuning, security updates, and incremental enhancements for existing apps.',
    fullDescription:
      'Structured technical support and lifecycle stewardship so production websites and web applications remain fast, secure, and dependable.',
    targetAudience: 'Businesses running active websites or custom applications needing reliable engineering continuity.',
    icon: 'wrench',
    features: [
      'Security dependency patching',
      'Query & frontend speed optimization',
      'Bug triage & hotfix turnaround',
      'Small iterative feature updates',
    ],
    benefits: [
      'Protects your existing software investment with dependable technical continuity',
      'Root-cause fixes instead of fragile workarounds',
      'Direct communication with engineers who understand your stack',
    ],
    deliverables: [
      'Baseline technical audit',
      'Scheduled maintenance updates',
      'Root-cause incident resolution',
      'Prioritized issue turnaround',
    ],
    technologies: ['React', 'TypeScript', 'Java', 'SQL Server'],
    startingPriceLabel: 'Included 45-Day / Retainer',
    deliveryTimeline: 'Ongoing',
    overviewDetails:
      'Protects your software investment with proactive dependency hygiene, frontend speed tuning, compatibility checks, and dependable technical communication.',
    education: getServiceEducation('Software Maintenance & Support', 'software-maintenance-and-support') ?? undefined,
    displayOrder: 4,
    published: true,
    seoTitle: 'Software Maintenance & Support — Velanture',
    seoDescription:
      'Ongoing software maintenance, dependency patching, bug fixes, and performance optimization from the Velanture engineering team.',
  },
  {
    id: 'svc-ui-ux-redesign',
    slug: 'ui-ux-and-website-redesign',
    title: 'UI/UX & Website Redesign',
    shortDescription:
      'Modernize outdated interfaces into accessible, high-clarity user journeys that improve trust and conversion.',
    fullDescription:
      'Interface architecture, layout refinement, responsive CSS engineering, and usability upgrades for existing web products.',
    targetAudience: 'Organizations whose current site feels dated, slow, or confusing on mobile devices.',
    icon: 'palette',
    features: [
      'Visual hierarchy & layout overhaul',
      'Mobile & tablet responsiveness audit',
      'Accessibility & contrast improvements',
      'Conversion-focused direct CTA architecture',
    ],
    benefits: [
      'Transforms cluttered pages into cohesive, legible digital experiences',
      'Eliminates mobile horizontal overflow and tiny touch targets',
      'Preserves functional routes and existing search equity during upgrades',
    ],
    deliverables: [
      'Interactive UI redesign implementation',
      'Unified design tokens & typography',
      'Cross-viewport responsive testing',
      'Handover documentation',
    ],
    technologies: ['React', 'TypeScript', 'CSS3', 'Accessibility'],
    startingPriceLabel: 'Starting ₹5,000',
    deliveryTimeline: '2 - 4 weeks',
    overviewDetails:
      'Transforms cluttered pages into cohesive, legible digital experiences aligned with modern brand standards while preserving functional routes and SEO equity.',
    education: getServiceEducation('UI/UX & Website Redesign', 'ui-ux-and-website-redesign') ?? undefined,
    displayOrder: 5,
    published: true,
    seoTitle: 'UI/UX & Website Redesign — Velanture',
    seoDescription:
      'Accessible, mobile-first UI/UX redesign and frontend modernization by Velanture to improve clarity, speed, and customer trust.',
  },
]
