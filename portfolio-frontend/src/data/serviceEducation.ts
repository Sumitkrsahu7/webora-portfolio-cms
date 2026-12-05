export interface ServiceEducationProfile {
  customerHeadline: string
  plainExplanation: string
  whyNeeded: string[]
  businessBenefits: string[]
  typicalDeliverables: string[]
  clientInputs: string[]
  scopeConsiderations: string[]
  faqs: Array<{ question: string; answer: string }>
}

const EDUCATION_PROFILES: Record<string, ServiceEducationProfile> = {
  web: {
    customerHeadline: 'Websites that help your business make a stronger first impression.',
    plainExplanation:
      'Your website is often the very first place potential customers visit to check if your business is legitimate, understand what you offer, and decide whether to get in touch. A properly structured business website replaces scattered social links with a clear, trustworthy home you own.',
    whyNeeded: [
      'Customers struggle to find accurate information about your products or services online.',
      'Your business currently relies only on social media profiles or messaging apps.',
      'Your existing website looks outdated or feels frustrating to read on a mobile phone.',
      'Visitors land on your site but have no obvious, simple way to request a quote or contact you.',
    ],
    businessBenefits: [
      'A clear, professional first impression that builds immediate trust with new visitors.',
      'Mobile-first layouts designed so phone users can read, scroll, and contact you effortlessly.',
      'Organized service and company pages so customers understand your value without calling to ask basic questions.',
      'Simple inquiry capture routed straight to your preferred contact workflow.',
    ],
    typicalDeliverables: [
      'Customer-focused Homepage, About, and Contact pages',
      'Dedicated Services and portfolio/work showcase sections',
      'Mobile-friendly responsive layout across phones, tablets, and desktops',
      'Inquiry & quote request forms with spam protection',
      'Search-friendly page titles, descriptions, and clean URLs',
      'Content management tools where dynamic updates are needed',
    ],
    clientInputs: [
      'A brief overview of your business and who your customers are',
      'The list of services or products you want to highlight',
      'Your logo, brand colors, or photos (if you already have them)',
      'Contact details (email, phone, or WhatsApp) where inquiries should go',
      '1–2 reference websites whose style you like (optional)',
    ],
    scopeConsiderations: [
      'Number of unique pages, custom forms, or dynamic CMS sections needed',
      'Whether content writing, photography sourcing, or third-party integrations are required',
      'Domain registration, cloud hosting, and paid external tools remain billed separately in your name',
    ],
    faqs: [
      {
        question: 'Do I need to write all the website text before contacting you?',
        answer:
          'No. You can share rough bullet points about your business in plain language, and we will help structure the page copy clearly during planning.',
      },
      {
        question: 'Will my website work properly on mobile phones?',
        answer:
          'Yes. Every website we build is designed mobile-first so text, buttons, images, and forms remain comfortable on smaller phone screens.',
      },
      {
        question: 'Will I be able to update text or projects later?',
        answer:
          'Where CMS management is included in your scope, you receive admin access so you can update services, projects, pricing, and FAQs yourself.',
      },
    ],
  },
  ecommerce: {
    customerHeadline: 'Online stores built to make browsing and buying simple on any phone.',
    plainExplanation:
      'Selling online should not require customers to message you back and forth for prices, photos, or availability. An e-commerce platform gives your catalog a clean storefront where buyers can explore products, filter options, and place orders confidently.',
    whyNeeded: [
      'You currently take orders manually through chat messages or spreadsheets.',
      'Customers ask repetitive questions about product variants, pricing, or availability.',
      'Your current store feels slow, cluttered, or difficult to check out on mobile.',
      'You want full ownership of your storefront instead of relying solely on marketplaces.',
    ],
    businessBenefits: [
      'Clear product presentation with categories, imagery, and pricing in one place.',
      'A smoother mobile shopping journey from product discovery to order inquiry or checkout.',
      'Less manual back-and-forth for your team when customers can find details themselves.',
      'Structured catalog management so adding or updating products stays organized.',
    ],
    typicalDeliverables: [
      'Product catalog with categories, search, and clean product detail views',
      'Mobile-optimized cart, inquiry, or payment gateway integration as scoped',
      'Order and customer inquiry management workflow',
      'Storefront content pages (About, Policies, Contact, FAQ)',
      'Optimized product image delivery for fast mobile loading',
    ],
    clientInputs: [
      'Your product list, categories, and pricing structure',
      'Product photos and basic descriptions (or sample items to start)',
      'Your preferred payment, shipping, or order-confirmation workflow',
      'Business policies (shipping, returns, support contact)',
    ],
    scopeConsiderations: [
      'Catalog size, product variants, and custom filtering needs',
      'Payment gateway, shipping, or invoicing integrations agreed during scoping',
      'Gateway transaction fees, domain, and hosting plans stay separate in your business accounts',
    ],
    faqs: [
      {
        question: 'Can we start with a smaller catalog and add more products later?',
        answer:
          'Yes. We design the catalog structure so you can launch with your core products and expand cleanly over time.',
      },
      {
        question: 'Do I own my store domain and customer data?',
        answer:
          'Yes. Domain registration, hosting, and store accounts remain under your business ownership.',
      },
    ],
  },
  design: {
    customerHeadline: 'Thoughtful design that makes your business clear, modern, and easy to use.',
    plainExplanation:
      'Good design is not just about making pages look decorative—it is about helping visitors immediately understand what you do, find what they need without confusion, and feel confident reaching out.',
    whyNeeded: [
      'Visitors leave your site or app quickly because pages feel cluttered or confusing.',
      'Your brand looks inconsistent across mobile and desktop screens.',
      'You are planning a new website or software product and want clear layouts before development starts.',
      'Important buttons, forms, or services are buried and hard to notice.',
    ],
    businessBenefits: [
      'Clear visual hierarchy that guides visitors naturally toward key information and inquiries.',
      'Consistent typography, spacing, and Dark/Light color systems tailored to your brand.',
      'Mobile-first layouts designed specifically for one-handed phone browsing.',
      'Reduced development rework by aligning on page structure early.',
    ],
    typicalDeliverables: [
      'Clear page structure and customer journey mapping',
      'Responsive UI design system (typography, colors, spacing, components)',
      'Mobile and desktop interface layouts for review before build',
      'Accessible contrast, focus states, and readable form design',
    ],
    clientInputs: [
      'Existing brand logo, colors, or guidelines (if available)',
      'Links to websites or apps whose clarity you admire',
      'Any current screens or materials you want to improve',
    ],
    scopeConsiderations: [
      'Number of key user journeys and unique page templates being designed',
      'Whether existing branding exists or visual direction is being established from scratch',
      'Full frontend/backend implementation is scoped separately if design-only is requested',
    ],
    faqs: [
      {
        question: 'Can you redesign an existing website without losing our current content?',
        answer:
          'Yes. We review your existing pages, keep what works, and reorganize the layout and messaging for better clarity.',
      },
    ],
  },
  software: {
    customerHeadline: 'Custom web applications tailored around how your business actually works.',
    plainExplanation:
      'Off-the-shelf tools do not always fit your exact workflow. Custom web software brings your client portals, bookings, internal dashboards, or data workflows together in one secure system built around your rules.',
    whyNeeded: [
      'Your team wastes hours copying data between spreadsheets, chats, and disconnected tools.',
      'Off-the-shelf software forces you to pay for features you never use while missing what you actually need.',
      'You need role-based portals for staff, partners, or customers.',
      'Manual follow-ups and approvals are causing delays or errors.',
    ],
    businessBenefits: [
      'A single, organized system tailored to your exact operational steps.',
      'Role-based access control so the right people see the right data.',
      'Reliable database structure and validated APIs built for long-term maintainability.',
      'Room to grow with new modules as your business evolves.',
    ],
    typicalDeliverables: [
      'Workflow discovery and clear system scope',
      'Custom web interface and role-based admin/user portals',
      'Secure backend APIs and relational database schema',
      'Validation, error handling, and deployment setup',
    ],
    clientInputs: [
      'A walkthrough of how your team handles the workflow today',
      'Who will use the system (customers, staff, admins) and what each role needs',
      'Any sample spreadsheets, forms, or reports you currently rely on',
    ],
    scopeConsiderations: [
      'Number of user roles, permissions, and data workflows in the first release',
      'External APIs, authentication rules, or migration of legacy spreadsheets',
      'Dedicated cloud infrastructure or third-party email/SMS providers are billed at actuals in your account',
    ],
    faqs: [
      {
        question: 'What if I only have a rough idea of the software we need?',
        answer:
          'That is completely fine. We start by understanding your current daily workflow and break the solution into clear, manageable milestones.',
      },
    ],
  },
  support: {
    customerHeadline: 'Dependable care to keep your website updated, secure, and running smoothly.',
    plainExplanation:
      'Launching a website is only the beginning. Ongoing maintenance ensures content updates, security patches, bug fixes, and visual tweaks are handled promptly without leaving you stranded.',
    whyNeeded: [
      'Your website has broken links, outdated text, or layout issues that nobody is maintaining.',
      'You want reliable technical help available when you need small updates or fixes.',
      'You prefer focusing on running your business rather than troubleshooting hosting or CMS issues.',
    ],
    businessBenefits: [
      'Peace of mind knowing a collaborative team can handle updates and fixes.',
      'Consistent performance, clean content, and up-to-date business details for visitors.',
      'Clear boundaries on what is included so there are no surprise bills.',
    ],
    typicalDeliverables: [
      'Content, image, and configuration update assistance',
      'Bug fixes and responsive layout adjustments',
      'Dependency and security hygiene checks',
      'Clear communication and issue resolution tracking',
    ],
    clientInputs: [
      'Access details for your existing site/CMS (where applicable)',
      'A list of updates, fixes, or pain points you want addressed',
    ],
    scopeConsiderations: [
      'Whether changes fall under minor text/layout updates or new feature development',
      'Access and documentation available for third-party platforms',
      'Major redesigns or new modules are always quoted separately with clear approval first',
    ],
    faqs: [
      {
        question: 'Does every new website include post-launch support?',
        answer:
          'Yes, launched builds include our 45-day post-deploy support window for bug fixes within original scope and CMS guidance.',
      },
    ],
  },
}

export function getServiceEducation(slug?: string | null, title?: string): ServiceEducationProfile {
  const key = `${slug || ''} ${title || ''}`.toLowerCase()
  if (key.includes('commerce') || key.includes('shop') || key.includes('store')) {
    return EDUCATION_PROFILES.ecommerce
  }
  if (key.includes('ui') || key.includes('ux') || key.includes('design') || key.includes('redesign')) {
    return EDUCATION_PROFILES.design
  }
  if (
    key.includes('custom') ||
    key.includes('software') ||
    key.includes('app') ||
    key.includes('portal') ||
    key.includes('full-stack') ||
    key.includes('fullstack') ||
    key.includes('backend') ||
    key.includes('api')
  ) {
    return EDUCATION_PROFILES.software
  }
  if (key.includes('maint') || key.includes('support') || key.includes('care')) {
    return EDUCATION_PROFILES.support
  }
  return EDUCATION_PROFILES.web
}
