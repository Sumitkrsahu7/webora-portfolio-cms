import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Compass, Globe, RefreshCw, ShoppingBag, Sparkles, Workflow } from 'lucide-react'
import { Magnetic, Reveal } from '../motion'

interface StarterOption {
  id: string
  label: string
  shortHint: string
  serviceParam: string
  recommendation: string
  nextStepNote: string
  icon: typeof Globe
}

const STARTER_OPTIONS: StarterOption[] = [
  {
    id: 'website',
    label: 'I need a website for my business',
    shortHint: 'First website or company presence',
    serviceParam: 'Web Development',
    recommendation:
      'A clean, mobile-friendly business website gives customers a clear place to learn about your services, trust your brand, and contact you directly.',
    nextStepNote: 'We will help you structure your pages, messaging, and inquiry flow.',
    icon: Globe,
  },
  {
    id: 'ecommerce',
    label: 'I want to sell products online',
    shortHint: 'Online store & product catalog',
    serviceParam: 'E-Commerce Development',
    recommendation:
      'An online store lets customers browse your catalog on their phone, place orders smoothly, and reach you without back-and-forth manual messaging.',
    nextStepNote: 'We will discuss your product count, payment preferences, and order flow.',
    icon: ShoppingBag,
  },
  {
    id: 'redesign',
    label: 'My current website needs a redesign',
    shortHint: 'Outdated look or poor mobile experience',
    serviceParam: 'UI/UX Design',
    recommendation:
      'A thoughtful redesign modernizes how your business looks, fixes mobile usability issues, and makes it much easier for visitors to take action.',
    nextStepNote: 'Share your current link and what feels frustrating—we will review it.',
    icon: RefreshCw,
  },
  {
    id: 'custom',
    label: 'I need a custom digital solution',
    shortHint: 'Portals, booking, or workflow tools',
    serviceParam: 'Custom Software',
    recommendation:
      'When spreadsheets and manual steps slow your team down, a tailored web application organizes your workflow in one reliable place.',
    nextStepNote: 'Tell us how your process works today in everyday language.',
    icon: Workflow,
  },
  {
    id: 'unsure',
    label: "I'm not sure what I need yet",
    shortHint: 'Looking for honest guidance first',
    serviceParam: '',
    recommendation:
      'You do not need technical terms or a finished specification to start. Describe your business goal, and our team will suggest the simplest path forward.',
    nextStepNote: 'Start a relaxed conversation with zero obligation.',
    icon: Compass,
  },
]

export default function GuidedProjectStarter() {
  const [selectedId, setSelectedId] = useState<string>(STARTER_OPTIONS[0].id)
  const radioRefs = useRef<Array<HTMLButtonElement | null>>([])
  const active = STARTER_OPTIONS.find((opt) => opt.id === selectedId) || STARTER_OPTIONS[0]
  const quoteHref = active.serviceParam
    ? `/request-quote?service=${encodeURIComponent(active.serviceParam)}`
    : '/request-quote'

  return (
    <section className="section starter-section" aria-labelledby="starter-heading">
      <div className="starter-shell">
        <div className="starter-intro">
          <p className="eyebrow">
            <Sparkles size={13} /> GUIDED PROJECT STARTER
          </p>
          <h2 id="starter-heading">
            Not sure where to start? <span>Pick what sounds closest.</span>
          </h2>
          <p className="section-intro">
            Choose the goal that matches your situation right now. We will tailor the next step so you never have to guess technical terms.
          </p>
        </div>

        <div className="starter-interactive">
          <div className="starter-options" role="radiogroup" aria-label="Select your project goal">
            {STARTER_OPTIONS.map((option, idx) => {
              const Icon = option.icon
              const isSelected = option.id === active.id
              return (
                <button
                  key={option.id}
                  ref={(el) => {
                    radioRefs.current[idx] = el
                  }}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  className={`starter-option-btn ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => setSelectedId(option.id)}
                  onKeyDown={(e) => {
                    let next = -1
                    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
                      next = (idx + 1) % STARTER_OPTIONS.length
                    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
                      next = (idx - 1 + STARTER_OPTIONS.length) % STARTER_OPTIONS.length
                    }
                    if (next >= 0) {
                      e.preventDefault()
                      setSelectedId(STARTER_OPTIONS[next].id)
                      radioRefs.current[next]?.focus()
                    }
                  }}
                >
                  <span className="starter-option-icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                  <span className="starter-option-copy">
                    <strong>{option.label}</strong>
                    <small>{option.shortHint}</small>
                  </span>
                </button>
              )
            })}
          </div>

          <Reveal key={active.id} immediate className="starter-result-card">
            <span className="starter-result-tag">RECOMMENDED NEXT STEP</span>
            <h3>{active.label}</h3>
            <p className="starter-result-body">{active.recommendation}</p>
            <p className="starter-result-note">{active.nextStepNote}</p>

            <div className="starter-result-actions">
              <Magnetic strength={0.14}>
                <Link className="button primary" to={quoteHref}>
                  {active.serviceParam ? `Discuss ${active.serviceParam}` : 'Start a Conversation'}{' '}
                  <ArrowUpRight size={16} />
                </Link>
              </Magnetic>
              <Link className="button secondary" to="/contact">
                Ask a Quick Question
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
