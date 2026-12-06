import type { ProcessStep } from './types'

export const processSteps: ProcessStep[] = [
  {
    id: 'step-1-discovery',
    stepNumber: 1,
    title: 'Discovery',
    description: 'Pinpoint business goals, user journeys, and operational requirements—zero jargon.',
    deliverableHint: 'Requirement Brief',
    published: true,
  },
  {
    id: 'step-2-strategy',
    stepNumber: 2,
    title: 'Strategy & Scope',
    description: 'Clear milestones, transparent INR estimate, and the right technical architecture.',
    deliverableHint: 'Architecture & Scope Plan',
    published: true,
  },
  {
    id: 'step-3-design',
    stepNumber: 3,
    title: 'UI/UX Design',
    description: 'Clean information hierarchy, mobile-first responsive layouts, and visual polish.',
    deliverableHint: 'Interactive UI System',
    published: true,
  },
  {
    id: 'step-4-engineering',
    stepNumber: 4,
    title: 'Engineering',
    description: 'Modular frontend and, where scoped, validated APIs and relational databases built to scale.',
    deliverableHint: 'Staging Build & Review',
    published: true,
  },
  {
    id: 'step-5-launch',
    stepNumber: 5,
    title: 'QA & Launch',
    description: 'Cross-device testing, SEO & security checks, and clean production rollout.',
    deliverableHint: 'Live Production Release',
    published: true,
  },
  {
    id: 'step-6-support',
    stepNumber: 6,
    title: '45-Day Post-Deploy',
    description: 'Included post-deploy care for bug fixes, minor tweaks, and smooth launch continuity.',
    deliverableHint: '45-Day Post-Deploy Support',
    published: true,
  },
]
