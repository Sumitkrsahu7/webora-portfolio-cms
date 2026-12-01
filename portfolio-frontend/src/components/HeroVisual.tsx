import { CheckCircle2, Layers3, ShieldCheck } from 'lucide-react'
import { BRAND } from '../config/brand'
import { SpotlightCard } from '../motion'

export default function HeroVisual() {
  return (
    <div className="hero-visual" aria-hidden="true">
      <SpotlightCard as="div" className="solution-preview-card hero-architecture">
        <div className="hero-arch-grid-bg" />
        <div className="hero-arch-orb" />

        <div className="solution-preview-head">
          <span className="solution-preview-badge">
            <Layers3 size={14} /> {BRAND.shortName} DELIVERY STANDARD
          </span>
          <span className="solution-preview-status">
            <ShieldCheck size={12} /> TEAM-MANAGED
          </span>
        </div>

        <div className="solution-preview-grid">
          <div className="solution-metric-box">
            <span>STARTER WEBSITES</span>
            <strong>From ₹4,000</strong>
          </div>
          <div className="solution-metric-box">
            <span>POST-LAUNCH CARE</span>
            <strong>6 Mo Basic Support</strong>
          </div>
          <div className="solution-metric-box">
            <span>OWNERSHIP</span>
            <strong>100% Client-Owned</strong>
          </div>
          <div className="solution-metric-box">
            <span>COLLABORATION</span>
            <strong>Milestone-Based</strong>
          </div>
        </div>

        <div className="solution-preview-list">
          <div className="solution-preview-item">
            <CheckCircle2 size={15} />
            <span>Responsive UI/UX across mobile, tablet &amp; desktop</span>
          </div>
          <div className="solution-preview-item">
            <CheckCircle2 size={15} />
            <span>CMS-powered updates without developer lock-in</span>
          </div>
          <div className="solution-preview-item">
            <CheckCircle2 size={15} />
            <span>Dedicated planning, engineering, QA &amp; launch support</span>
          </div>
        </div>
      </SpotlightCard>
    </div>
  )
}
