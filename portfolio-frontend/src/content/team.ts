import type { TeamMember } from './types'

/**
 * Sample team profiles — replace with your actual Velanture team members before final launch.
 */
export const teamMembers: TeamMember[] = [
  {
    id: 'team-sample-lead',
    name: 'Sample Lead Engineer',
    designation: 'Full-Stack Architecture & Delivery',
    shortBio:
      'Leads technical architecture, backend/frontend engineering, and production deployment workflows. (Sample profile — edit in src/content/team.ts)',
    displayOrder: 1,
    published: true,
  },
  {
    id: 'team-sample-design',
    name: 'Sample UI/UX Designer',
    designation: 'Product Design & Responsive Systems',
    shortBio:
      'Designs mobile-first interfaces, interactive prototypes, and accessible visual systems tailored to business goals. (Sample profile — edit in src/content/team.ts)',
    displayOrder: 2,
    published: true,
  },
  {
    id: 'team-sample-frontend',
    name: 'Sample Frontend Engineer',
    designation: 'React, TypeScript & Performance QA',
    shortBio:
      'Builds fast, SEO-ready web interfaces and verifies cross-device responsiveness from 320px mobile to desktop. (Sample profile — edit in src/content/team.ts)',
    displayOrder: 3,
    published: true,
  },
]
