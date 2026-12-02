import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Magnetic, Reveal, TextReveal } from '../motion'

interface CtaBandProps {
  eyebrow?: string
  headline?: string
  accentWords?: number
  description?: string
  primaryLabel?: string
  primaryTo?: string
  secondaryLabel?: string
  secondaryTo?: string
}

export default function CtaBand({
  eyebrow = 'READY WHEN YOU ARE',
  headline = "Have an idea? Let's make it happen.",
  accentWords = 3,
  description = 'You do not need every technical detail figured out. Share what your business is trying to achieve, and we will help you map out a practical path forward.',
  primaryLabel = 'Start a Conversation',
  primaryTo = '/request-quote',
  secondaryLabel = 'Send a Message',
  secondaryTo = '/contact',
}: CtaBandProps) {
  return (
    <section className="cta-band" aria-label="Project inquiry call to action">
      <div className="cta-band-glow" aria-hidden="true" />
      <Reveal>
        <p className="eyebrow">{eyebrow}</p>
      </Reveal>
      <TextReveal text={headline} as="h2" accentLastWords={accentWords} />
      <Reveal delayMs={110}>
        <p className="cta-band-copy">{description}</p>
      </Reveal>
      <Reveal delayMs={180}>
        <div className="hero-actions cta-band-actions">
          <Magnetic strength={0.15}>
            <Link className="button primary" to={primaryTo}>
              {primaryLabel} <ArrowUpRight size={16} />
            </Link>
          </Magnetic>
          <Link className="button secondary" to={secondaryTo}>
            {secondaryLabel} <ArrowRight size={16} />
          </Link>
        </div>
      </Reveal>
    </section>
  )
}
