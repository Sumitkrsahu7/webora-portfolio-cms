import { useState } from 'react'
import { CheckCircle2, Globe, ShoppingBag, Workflow } from 'lucide-react'
import { BRAND } from '../config/brand'

interface PreviewMode {
  id: 'website' | 'store' | 'app'
  label: string
  eyebrow: string
  headline: string
  caption: string
  highlights: string[]
  icon: typeof Globe
}

const PREVIEW_MODES: PreviewMode[] = [
  {
    id: 'website',
    label: 'Website',
    eyebrow: 'BUSINESS PRESENCE',
    headline: 'A clear online home that builds immediate trust',
    caption: 'Structured for phones first—so visitors quickly see what you offer and how to reach you.',
    highlights: ['Mobile-first layout', 'Clear service pages', 'Simple enquiry path'],
    icon: Globe,
  },
  {
    id: 'store',
    label: 'Online Store',
    eyebrow: 'PRODUCT CATALOG',
    headline: 'Make browsing and ordering effortless on any phone',
    caption: 'Organized categories, fast product imagery, and clear order flows without manual chat back-and-forth.',
    highlights: ['Structured catalog', 'Fast mobile browsing', 'Direct order capture'],
    icon: ShoppingBag,
  },
  {
    id: 'app',
    label: 'Web Solution',
    eyebrow: 'CUSTOM WORKFLOW',
    headline: 'Tailored tools built around how your team works',
    caption: 'Replace scattered spreadsheets with one calm, role-based system your staff and clients can use.',
    highlights: ['Role-based access', 'CMS & client portals', 'Maintained architecture'],
    icon: Workflow,
  },
]

export default function HeroVisual() {
  const [modeId, setModeId] = useState<PreviewMode['id']>('website')
  const active = PREVIEW_MODES.find((m) => m.id === modeId) || PREVIEW_MODES[0]

  return (
    <div className="hero-stage">
      <div className="hero-stage-tabs" role="tablist" aria-label="Explore what WEBORA builds">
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

      <div className="hero-wireframe" role="tabpanel">
        <div className="hero-wf-chrome">
          <div className="agency-window-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <span className="hero-wf-brand">{BRAND.shortName.toLowerCase()}.studio</span>
          <span className="hero-wf-tag">{active.eyebrow}</span>
        </div>

        <div className="hero-wf-canvas">
          {/* Architectural SVG / UI Layout Preview */}
          <div className="hero-wf-art" aria-hidden="true">
            <div className="wf-art-header">
              <span className="wf-pill-wide" />
              <span className="wf-pill-sm" />
            </div>
            <div className="wf-art-grid" data-mode={active.id}>
              <div className="wf-block-primary">
                <div className="wf-line-lg" />
                <div className="wf-line-md" />
                <div className="wf-cta-bar" />
              </div>
              <div className="wf-block-stack">
                <div className="wf-mini-card" />
                <div className="wf-mini-card" />
              </div>
            </div>
          </div>

          <div className="hero-wf-copy">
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
    </div>
  )
}
