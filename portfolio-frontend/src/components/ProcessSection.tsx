import { useEffect, useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Code2,
  Compass,
  HeartHandshake,
  Map,
  Palette,
  Rocket,
  Sparkles,
} from 'lucide-react'
import { getProcessSteps, subscribeApiCache, type ProcessStep } from '../api'
import { SpotlightCard, TextReveal, Tilt3D } from '../motion'

const STAGE_ICONS = [Compass, Map, Palette, Code2, Rocket, HeartHandshake]

const DEFAULT_PROCESS_STEPS: Array<{
  stepNumber: number
  title: string
  description: string
  deliverableHint: string
}> = [
  {
    stepNumber: 1,
    title: 'Discovery',
    description: 'Pinpoint business goals, user journeys, and bottlenecks—zero jargon.',
    deliverableHint: 'Requirement Brief',
  },
  {
    stepNumber: 2,
    title: 'Strategy & Scope',
    description: 'Clear milestones, transparent INR estimate, and the right tech stack.',
    deliverableHint: 'Architecture Plan',
  },
  {
    stepNumber: 3,
    title: '3D & UI/UX Design',
    description: 'Interactive wireframes, orientation-safe layouts, and visual polish.',
    deliverableHint: 'Interactive UI System',
  },
  {
    stepNumber: 4,
    title: 'Engineering',
    description: 'Modular frontend, validated APIs, and CMS integration built to scale.',
    deliverableHint: 'Staging Build & CMS',
  },
  {
    stepNumber: 5,
    title: 'QA & Launch',
    description: 'Cross-device testing, security checks, and fast production rollout.',
    deliverableHint: 'Live Release',
  },
  {
    stepNumber: 6,
    title: '45-Day Post-Deploy',
    description: 'Included post-deploy care for fixes, tweaks, and smooth growth.',
    deliverableHint: '45-Day Post-Deploy Support',
  },
]

export default function ProcessSection() {
  const [steps, setSteps] = useState<ProcessStep[]>([])
  const [activeIndex, setActiveIndex] = useState(0)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  useEffect(() => {
    let active = true
    getProcessSteps()
      .then((data) => {
        if (active) setSteps(data.filter((s) => s.published))
      })
      .catch(() => {})

    const unsub = subscribeApiCache<ProcessStep[]>('/public/process-steps', (data) => {
      if (active) setSteps(data.filter((s) => s.published))
    })

    return () => {
      active = false
      unsub()
    }
  }, [])

  const displaySteps =
    steps.length > 0
      ? [...steps].sort((a, b) => a.stepNumber - b.stepNumber)
      : DEFAULT_PROCESS_STEPS

  const safeIndex = Math.min(activeIndex, Math.max(0, displaySteps.length - 1))
  const current = displaySteps[safeIndex]
  const ActiveIcon = STAGE_ICONS[safeIndex % STAGE_ICONS.length]

  return (
    <section className="process-section section" aria-labelledby="process-heading">
      <div className="section-heading">
        <div>
          <p className="eyebrow">
            <Sparkles size={13} aria-hidden="true" /> HOW WE DELIVER
          </p>
          <TextReveal
            text="Six sharp stages from idea to launch."
            as="h2"
            accentLastWords={3}
          />
        </div>
        <div className="process-nav-arrows" aria-label="Step navigation">
          <button
            type="button"
            className="process-arrow-btn"
            aria-label="Previous stage"
            onClick={() =>
              setActiveIndex((prev) => (prev - 1 + displaySteps.length) % displaySteps.length)
            }
          >
            <ChevronLeft size={16} />
          </button>
          <span className="process-counter">
            {String(safeIndex + 1).padStart(2, '0')} / {String(displaySteps.length).padStart(2, '0')}
          </span>
          <button
            type="button"
            className="process-arrow-btn"
            aria-label="Next stage"
            onClick={() => setActiveIndex((prev) => (prev + 1) % displaySteps.length)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Interactive Stage Pill Selector */}
      <div className="process-stepper-rail" role="tablist" aria-label="Delivery stages">
        {displaySteps.map((step, index) => {
          const Icon = STAGE_ICONS[index % STAGE_ICONS.length]
          const isActive = index === safeIndex
          return (
            <button
              key={step.stepNumber + step.title}
              ref={(el) => {
                tabRefs.current[index] = el
              }}
              id={`process-tab-${step.stepNumber}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`process-panel-${step.stepNumber}`}
              tabIndex={isActive ? 0 : -1}
              className={`process-step-pill ${isActive ? 'is-active' : ''}`}
              onClick={() => setActiveIndex(index)}
              onKeyDown={(e) => {
                let next = -1
                if (e.key === 'ArrowRight') next = (index + 1) % displaySteps.length
                else if (e.key === 'ArrowLeft') next = (index - 1 + displaySteps.length) % displaySteps.length
                else if (e.key === 'Home') next = 0
                else if (e.key === 'End') next = displaySteps.length - 1
                if (next >= 0) {
                  e.preventDefault()
                  setActiveIndex(next)
                  tabRefs.current[next]?.focus()
                }
              }}
            >
              <span className="process-pill-num">{String(step.stepNumber).padStart(2, '0')}</span>
              <Icon size={15} aria-hidden="true" />
              <span className="process-pill-title">{step.title}</span>
            </button>
          )
        })}
      </div>

      {/* 3D Active Stage Showcase */}
      {current && (
        <Tilt3D maxTilt={4.5} perspective={1100} scale={1.008}>
          <SpotlightCard className="process-stage-showcase" key={current.stepNumber}>
            <div
              id={`process-panel-${current.stepNumber}`}
              role="tabpanel"
              aria-labelledby={`process-tab-${current.stepNumber}`}
              style={{ display: 'contents' }}
            >
            <div className="process-showcase-left">
              <div className="process-icon-orb" aria-hidden="true">
                <ActiveIcon size={24} />
              </div>
              <div>
                <span className="process-stage-kicker">
                  STAGE {String(current.stepNumber).padStart(2, '0')}
                </span>
                <h3>{current.title}</h3>
              </div>
            </div>

            <p className="process-showcase-desc">{current.description}</p>

            {current.deliverableHint && (
              <div className="process-deliverable-chip">
                <span>Deliverable</span>
                <strong>{current.deliverableHint}</strong>
              </div>
            )}
            </div>
          </SpotlightCard>
        </Tilt3D>
      )}
    </section>
  )
}
