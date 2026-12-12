import type { FaqItem } from './types'

export const faqs: FaqItem[] = [
  {
    id: 'faq-pricing',
    question: 'What is the starting cost for a business website at Velanture?',
    answer:
      'Static websites start at ₹4,000, multi-page business websites start at ₹5,000 – ₹6,000, and advanced dynamic websites with custom modules start at ₹8,000 – ₹10,000. E-commerce and custom web applications are quoted transparently based on features.',
    category: 'Pricing',
    displayOrder: 1,
    published: true,
  },
  {
    id: 'faq-billing',
    question: 'Are domain name and web hosting included in the package prices?',
    answer:
      'No. Domain registration, cloud hosting beyond free static tiers, SSL/CDN upgrades, and third-party APIs or payment gateway charges are billed separately so ownership stays 100% in your name.',
    category: 'Billing',
    displayOrder: 2,
    published: true,
  },
  {
    id: 'faq-support',
    question: 'How does the 45-day post-deploy support work after launch?',
    answer:
      'Every launched website includes 45 days of basic post-deploy support covering minor text or image guidance and bug fixes within the original scope. Major new modules or full redesigns are scoped separately.',
    category: 'Support',
    displayOrder: 3,
    published: true,
  },
  {
    id: 'faq-timeline',
    question: 'How long does it typically take to build and launch a website?',
    answer:
      'Static and starter websites typically launch within 1 – 2 weeks once content is finalized. Business and advanced websites usually take 2 – 4 weeks, while custom platforms follow milestone-based timelines.',
    category: 'Timeline',
    displayOrder: 4,
    published: true,
  },
  {
    id: 'faq-updates',
    question: 'Can our website be updated or expanded as our business grows?',
    answer:
      'Yes. Static company websites are organized into modular content files for fast updates with zero server cost, and if your business later needs dynamic accounts, portals, or databases, we can scope an upgrade cleanly.',
    category: 'Architecture',
    displayOrder: 5,
    published: true,
  },
  {
    id: 'faq-contact',
    question: 'How do we start a project or discuss requirements with Velanture?',
    answer:
      'Click any WhatsApp or Email contact button on the website to message our team directly with your project goals. We review your requirements and share a clear scope, cost breakdown, and timeline.',
    category: 'Process',
    displayOrder: 6,
    published: true,
  },
]
