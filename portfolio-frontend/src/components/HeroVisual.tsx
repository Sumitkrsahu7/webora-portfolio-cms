import { useState } from 'react'
import { CheckCircle2, Cpu, Layers3, Rocket, ShoppingBag, Sparkles, Zap } from 'lucide-react'
import { BRAND } from '../config/brand'
import { Tilt3D } from '../motion'

interface PreviewMode {
  id: 'website' | 'store' | 'app'
  label: string
  eyebrow: string
  headline: string
  caption: string
  metricLabel: string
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
    metricLabel: 'Speed & UX',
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
    metricLabel: 'Mobile Flow',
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
    metricLabel: 'Architecture',
    metricValue: 'Role-Safe',
    highlights: ['JWT & RBAC security', 'Real-time CMS', 'Scalable APIs'],
    icon: Cpu,
    accent: 'coral',
  },
]

export default function HeroVisual() {
  const [modeId, setModeId] = useState<PreviewMode['id']>('website')
  const active = PREVIEW_MODES.find((m) => m.id === modeId) || PREVIEW_MODES[0]

  return (
    <div className="hero-stage" data-accent={active.accent}>
      <div className="hero-stage-tabs" role="tablist" aria-label={`Explore what ${BRAND.name} builds`}>
        {PREVIEW_MODES.map((mode) => {
          const Icon = mode.icon
          const selected = mode.id === active.id
          return (
            <button
              key={mode.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={`hero-stage-tab ${selected ? 'is-active' : ''}`}
              onClick={() => setModeId(mode.id)}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{mode.label}</span>
            </button>
          )
        })}
      </div>

      <Tilt3D maxTilt={7} perspective={1100} scale={1.015} className="hero-wireframe-3d">
        <div className="hero-wireframe hero-wireframe-adv" role="tabpanel" data-accent={active.accent}>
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
            <div className="hero-wf-art hero-wf-art-3d" aria-hidden="true">
              <div className="wf-art-header">
                <span className="wf-pill-wide" />
                <span className="wf-metric-badge">
                  <Zap size={11} />
                  {active.metricValue}
                </span>
              </div>
              <div className="wf-art-grid" data-mode={active.id}>
                <div className="wf-block-primary">
                  <div className="wf-line-lg" />
                  <div className="wf-line-md" />
                  <div className="wf-cta-bar" />
                </div>
                <div className="wf-block-stack">
                  <div className="wf-mini-card">
                    <Layers3 size={13} />
                  </div>
                  <div className="wf-mini-card">
                    <span className="wf-mini-label">{active.metricLabel}</span>
                  </div>
                </div>
              </div>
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
