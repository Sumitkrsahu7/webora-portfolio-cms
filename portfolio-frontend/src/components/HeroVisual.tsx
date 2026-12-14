import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react'
import { CheckCircle2, Cpu, Rocket, ShoppingBag, Sparkles } from 'lucide-react'
import { BRAND } from '../config/brand'
import { Tilt3D, isFinePointer, useReducedMotion } from '../motion'
import type { Hero3DMode } from './Hero3DScene'

const Hero3DScene = lazy(() => import('./Hero3DScene'))

class Hero3DErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children
  }
}

interface PreviewMode {
  id: Hero3DMode
  label: string
  eyebrow: string
  headline: string
  caption: string
  metricValue: string
  highlights: string[]
  icon: typeof Rocket
  accent: 'indigo' | 'teal' | 'coral'
}

const PREVIEW_MODES: PreviewMode[] = [
  {
    id: 'website',
    label: 'Websites',
    eyebrow: 'HIGH-CONVERTING WEB',
    headline: 'Sharp digital presence built to convert on every screen',
    caption: 'Fast-loading, mobile-first architecture that turns first-time visitors into real inquiries.',
    metricValue: '99+ Core',
    highlights: ['3D & motion polish', 'Instant lead capture', 'SEO-ready structure'],
    icon: Rocket,
    accent: 'indigo',
  },
  {
    id: 'store',
    label: 'E-Commerce',
    eyebrow: 'FRICTIONLESS COMMERCE',
    headline: 'Tap-to-order storefronts engineered for mobile buyers',
    caption: 'Visual catalogs, smart filtering, and clean checkout flows—zero chat back-and-forth.',
    metricValue: '3-Tap Buy',
    highlights: ['Dynamic catalog', 'Instant search & filters', 'Direct order sync'],
    icon: ShoppingBag,
    accent: 'teal',
  },
  {
    id: 'app',
    label: 'Custom Apps',
    eyebrow: 'TAILORED SYSTEMS',
    headline: 'Replace messy spreadsheets with one unified workspace',
    caption: 'Role-based portals, CMS dashboards, and automated workflows tailored to your team.',
    metricValue: 'Role-Safe',
    highlights: ['Secure admin dashboard', 'Easy content updates', 'Fast, reliable data'],
    icon: Cpu,
    accent: 'coral',
  },
]

function Lightweight3DFallback({
  active,
  onEnable3D,
  canEnable3D,
}: {
  active: PreviewMode
  onEnable3D: () => void
  canEnable3D: boolean
}) {
  const Icon = active.icon
  return (
    <div className="hero-r3f-fallback hero-static-preview" data-accent={active.accent}>
      <div className="hero-static-orb" aria-hidden="true">
        <span className="hero-static-ring" />
        <Icon size={28} />
      </div>
      <span className="hero-static-metric">{active.metricValue}</span>
      {canEnable3D && (
        <button type="button" className="hero-enable-3d-btn" onClick={onEnable3D}>
          Load Interactive 3D
        </button>
      )}
    </div>
  )
}

export default function HeroVisual() {
  const [modeId, setModeId] = useState<Hero3DMode>('website')
  const [enable3D, setEnable3D] = useState(false)
  const [paused, setPaused] = useState(false)
  const reduced = useReducedMotion()
  const stageRef = useRef<HTMLDivElement | null>(null)
  const resumeTimerRef = useRef<number | null>(null)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const active = PREVIEW_MODES.find((m) => m.id === modeId) || PREVIEW_MODES[0]

  useEffect(() => {
    if (reduced || paused) return
    const timer = window.setInterval(() => {
      setModeId((prev) => {
        const idx = PREVIEW_MODES.findIndex((m) => m.id === prev)
        return PREVIEW_MODES[(idx + 1) % PREVIEW_MODES.length].id
      })
    }, 4500)
    return () => window.clearInterval(timer)
  }, [reduced, paused])

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current !== null) {
        window.clearTimeout(resumeTimerRef.current)
      }
    }
  }, [])

  const selectModeWithPause = (nextId: Hero3DMode) => {
    setModeId(nextId)
    setPaused(true)
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current)
    }
    resumeTimerRef.current = window.setTimeout(() => {
      setPaused(false)
    }, 8000)
  }

  // Defer heavy WebGL Three.js bundle until browser is idle on capable fine-pointer devices
  useEffect(() => {
    if (reduced || !isFinePointer()) return
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(() => setEnable3D(true), { timeout: 1800 })
      return () => win.cancelIdleCallback?.(id)
    }
    const timer = window.setTimeout(() => setEnable3D(true), 1400)
    return () => window.clearTimeout(timer)
  }, [reduced])

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let nextIdx = -1
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % PREVIEW_MODES.length
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + PREVIEW_MODES.length) % PREVIEW_MODES.length
    else if (e.key === 'Home') nextIdx = 0
    else if (e.key === 'End') nextIdx = PREVIEW_MODES.length - 1

    if (nextIdx >= 0) {
      e.preventDefault()
      selectModeWithPause(PREVIEW_MODES[nextIdx].id)
      tabRefs.current[nextIdx]?.focus()
    }
  }

  const staticPreview = (
    <Lightweight3DFallback
      active={active}
      canEnable3D={!reduced && !enable3D}
      onEnable3D={() => setEnable3D(true)}
    />
  )

  return (
    <div
      ref={stageRef}
      className="hero-stage"
      data-accent={active.accent}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!stageRef.current?.contains(e.relatedTarget as Node | null)) {
          setPaused(false)
        }
      }}
    >
      <div className="hero-stage-tabs" role="tablist" aria-label={`Explore what ${BRAND.name} builds`}>
        {PREVIEW_MODES.map((mode, idx) => {
          const Icon = mode.icon
          const selected = mode.id === active.id
          return (
            <button
              key={mode.id}
              ref={(el) => {
                tabRefs.current[idx] = el
              }}
              id={`hero-tab-${mode.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`hero-panel-${mode.id}`}
              tabIndex={selected ? 0 : -1}
              className={`hero-stage-tab ${selected ? 'is-active' : ''}`}
              onClick={() => selectModeWithPause(mode.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{mode.label}</span>
            </button>
          )
        })}
      </div>

      <Tilt3D maxTilt={5} perspective={1100} scale={1.01} className="hero-wireframe-3d">
        <div
          id={`hero-panel-${active.id}`}
          className="hero-wireframe hero-wireframe-adv"
          role="tabpanel"
          aria-labelledby={`hero-tab-${active.id}`}
          data-accent={active.accent}
        >
          <div className="hero-wf-chrome">
            <div className="agency-window-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <span className="hero-wf-brand">{BRAND.shortName.toLowerCase()}.studio</span>
            <span className="hero-wf-tag">
              <Sparkles size={11} aria-hidden="true" />
              {active.eyebrow}
            </span>
          </div>

          <div className="hero-wf-canvas">
            <div className="hero-3d-canvas-shell">
              {enable3D ? (
                <Hero3DErrorBoundary fallback={staticPreview}>
                  <Suspense fallback={staticPreview}>
                    <Hero3DScene mode={active.id} />
                  </Suspense>
                </Hero3DErrorBoundary>
              ) : (
                staticPreview
              )}
            </div>

            <div className="hero-wf-copy" key={active.id}>
              <strong>{active.headline}</strong>
              <p>{active.caption}</p>
              <ul className="hero-wf-checks">
                {active.highlights.map((item) => (
                  <li key={item}>
                    <CheckCircle2 size={14} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Tilt3D>
    </div>
  )
}
