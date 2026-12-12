import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  ShieldCheck,
  Sparkles,
  Github,
  Linkedin,
  Globe,
  Mail,
  Briefcase,
  MessageCircle,
  Phone,
  Clock,
} from 'lucide-react'
import { COMPANY_INFO, SITE_CONFIG, getPublishedCapabilities } from '../content'
import type { CapabilitySkill } from '../content/types'
import { BRAND } from '../config/brand'
import { Reveal, SpotlightCard } from '../motion'
import { isSafeExternalUrl } from '../utils'
import { buildEmailUrl, buildWhatsAppUrl } from '../utils/contact'

function PageHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string
  title: React.ReactNode
  description: string
}) {
  return (
    <Reveal immediate className="page-heading">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="page-title">{title}</h1>
      <p className="page-intro">{description}</p>
    </Reveal>
  )
}

export function Skills() {
  const skills = getPublishedCapabilities()

  const groups = skills.reduce<Record<string, CapabilitySkill[]>>((result, skill) => {
    const category = skill.category?.trim() || 'Other'
    if (!result[category]) result[category] = []
    result[category].push(skill)
    return result
  }, {})

  return (
    <section className="page-section">
      <PageHeading
        eyebrow="TECHNICAL CAPABILITIES"
        title={
          <>
            The tools behind
            <br />
            <span>our team&apos;s solutions.</span>
          </>
        }
        description={`A selection of technologies and engineering areas our team uses at ${BRAND.name}. Specific project stacks are listed on their individual case study pages.`}
      />

      {skills.length === 0 ? (
        <div className="empty-state">
          Technical capabilities are being updated. Contact our team via WhatsApp or email to discuss your stack requirements.
        </div>
      ) : (
        <div className="skill-grid">
          {Object.entries(groups).map(([name, categorySkills], idx) => (
            <Reveal key={name} delayMs={idx * 55}>
              <SpotlightCard as="div" className="skill-card">
                <h2>{name}</h2>
                <div className="tags">
                  {categorySkills.map((skill) => (
                    <span key={skill.id}>{skill.name}</span>
                  ))}
                </div>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      )}

      <p className="page-note">
        Technology choices depend on each project&apos;s requirements. Our team selects the stack best suited for performance, maintainability, and budget.
      </p>
    </section>
  )
}

const QUICK_TOPICS = [
  {
    label: 'New Website',
    subject: 'New Business Website Enquiry',
    message: `Hello ${BRAND.name} team, we would like to build a new business website.`,
  },
  {
    label: 'E-Commerce Store',
    subject: 'E-Commerce Storefront Enquiry',
    message: `Hello ${BRAND.name} team, we are looking to launch an online store.`,
  },
  {
    label: 'Custom Web App',
    subject: 'Custom Web App / Dashboard Enquiry',
    message: `Hello ${BRAND.name} team, we need help building a custom web application.`,
  },
  {
    label: 'Redesign & Speed',
    subject: 'Website Redesign & Performance Audit',
    message: `Hello ${BRAND.name} team, we want to redesign and speed up our existing website.`,
  },
  {
    label: 'General Question',
    subject: 'General Project Question',
    message: `Hello ${BRAND.name} team, I have a question about your services and pricing.`,
  },
]

export function Contact() {
  const [selectedTopic, setSelectedTopic] = useState(QUICK_TOPICS[0])
  const [copiedEmail, setCopiedEmail] = useState(false)

  const primaryEmail = SITE_CONFIG.contactEmail
  const whatsappUrl = buildWhatsAppUrl(selectedTopic.message)
  const mailtoUrl = buildEmailUrl(
    selectedTopic.subject,
    `${selectedTopic.message}\n\nBusiness / Name:\nTimeline:\nDetails:`,
  )

  function handleCopyEmail(email: string) {
    navigator.clipboard
      ?.writeText(email)
      .then(() => {
        setCopiedEmail(true)
        window.setTimeout(() => setCopiedEmail(false), 2000)
      })
      .catch(() => {})
  }

  return (
    <section className="page-section">
      <div className="contact-hero-grid">
        <PageHeading
          eyebrow="CONTACT OUR TEAM"
          title={
            <>
              Have something
              <br />
              <span>in mind?</span>
            </>
          }
          description="Reach out directly on WhatsApp or email—no lengthy forms or accounts needed. Pick a topic below to pre-fill your message and start a conversation with our team."
        />

        <aside className="contact-quick-hub" aria-label="Quick topic selector and direct contact">
          <div className="contact-quick-head">
            <span className="eyebrow" style={{ marginBottom: 0 }}>
              <Sparkles size={12} aria-hidden="true" /> QUICK START
            </span>
            <span className="contact-sla-pill">{SITE_CONFIG.responseSla}</span>
          </div>

          <p className="contact-quick-label">
            Pick a topic to pre-fill your WhatsApp or email message:
          </p>

          <div className="contact-topic-chips" role="group" aria-label="Enquiry topic presets">
            {QUICK_TOPICS.map((topic) => {
              const active = selectedTopic.label === topic.label
              return (
                <button
                  key={topic.label}
                  type="button"
                  className={`contact-topic-chip ${active ? 'active' : ''}`}
                  onClick={() => setSelectedTopic(topic)}
                >
                  {topic.label}
                </button>
              )
            })}
          </div>

          {primaryEmail && (
            <div className="contact-copy-row">
              <div>
                <span>DIRECT EMAIL</span>
                <strong>{primaryEmail}</strong>
              </div>
              <button
                type="button"
                className="contact-copy-btn"
                onClick={() => handleCopyEmail(primaryEmail)}
                aria-label="Copy email address"
              >
                {copiedEmail ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedEmail ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          )}
        </aside>
      </div>

      <div className="quote-layout">
        <div className="contact-card">
          <ShieldCheck size={28} />

          <h2>Direct WhatsApp &amp; Email Contact</h2>

          <p>
            To keep communication fast and privacy-friendly, {BRAND.name} handles all enquiries directly via WhatsApp and email without storing personal form submissions on our servers.
          </p>

          <div className="contact-topic-preview">
            <p className="eyebrow" style={{ marginBottom: '6px' }}>SELECTED TOPIC: {selectedTopic.label.toUpperCase()}</p>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{selectedTopic.message}</p>
          </div>

          <div className="hero-actions" style={{ marginTop: '22px', flexWrap: 'wrap', gap: '12px' }}>
            <a
              className="button primary whatsapp-btn"
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={16} />
              Chat on WhatsApp ({SITE_CONFIG.whatsappDisplay})
              <ArrowUpRight size={15} />
            </a>

            <a className="button secondary" href={mailtoUrl}>
              <Mail size={16} />
              Send Email ({primaryEmail})
            </a>
          </div>

          <p className="form-legal-note" style={{ marginTop: '18px' }}>
            We never collect or store enquiry data on this website. See our{' '}
            <Link to="/privacy-policy">Privacy Policy</Link> and{' '}
            <Link to="/terms">Engagement Terms</Link>.
          </p>
        </div>

        <aside className="quote-sidebar">
          <div className="quote-aside-card">
            <h3>What happens next?</h3>
            <ul className="quote-steps-list">
              <li>1. Message us directly on WhatsApp or email with your goal.</li>
              <li>2. We review your needs—no technical jargon required.</li>
              <li>3. We discuss a clear, suitable approach together.</li>
              <li>4. We outline transparent next steps before any build begins.</li>
            </ul>
          </div>

          <div className="quote-aside-card">
            <h3>Direct Channels</h3>
            <div className="contact-channels-list">
              {primaryEmail && (
                <a className="contact-channel-item" href={`mailto:${primaryEmail}`}>
                  <Mail size={16} />
                  <span>{primaryEmail}</span>
                </a>
              )}
              <a
                className="contact-channel-item"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={16} />
                <span>WhatsApp: {SITE_CONFIG.whatsappDisplay}</span>
              </a>
              <a className="contact-channel-item" href={SITE_CONFIG.secondaryPhoneHref}>
                <Phone size={16} />
                <span>Call: {SITE_CONFIG.secondaryPhone}</span>
              </a>
              {(SITE_CONFIG.responseSla || SITE_CONFIG.businessHours) && (
                <div className="quote-sla-box">
                  <Clock size={16} />
                  <div>
                    {SITE_CONFIG.responseSla && <p>{SITE_CONFIG.responseSla}</p>}
                    {SITE_CONFIG.businessHours && <small>{SITE_CONFIG.businessHours}</small>}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="quote-aside-card">
            <h3>Need to outline your scope?</h3>
            <p>Use our interactive scope builder to pick a package or timeline and launch WhatsApp or email pre-filled.</p>
            <Link className="button primary" to="/request-quote">
              Project Scope &amp; Contact <ArrowUpRight size={15} />
            </Link>
          </div>
        </aside>
      </div>
    </section>
  )
}

export function Profile() {
  const name = BRAND.name
  const headline = SITE_CONFIG.tagline
  const bio = COMPANY_INFO.story
  const location = SITE_CONFIG.location
  const email = SITE_CONFIG.contactEmail

  return (
    <section className="page-section profile-page">
      <PageHeading
        eyebrow="TEAM OVERVIEW"
        title={
          <>
            {name}
            <br />
            <span>{headline}</span>
          </>
        }
        description={
          location
            ? `Based in ${location}. Collaborative full-stack engineering, UI/UX, and reliable web delivery.`
            : 'Collaborative full-stack engineering, UI/UX, and reliable web delivery.'
        }
      />

      <div className="profile-detail-card">
        <div className="profile-bio-block">
          <h2>About Our Team</h2>
          <p>{bio}</p>
        </div>

        <div className="profile-links-row">
          {email && (
            <a href={`mailto:${email}`} className="profile-link-badge">
              <Mail size={15} /> {email}
            </a>
          )}
          {isSafeExternalUrl(SITE_CONFIG.socialLinks.github) && (
            <a
              href={SITE_CONFIG.socialLinks.github}
              target="_blank"
              rel="noopener noreferrer"
              className="profile-link-badge"
            >
              <Github size={15} /> GitHub
            </a>
          )}
          {isSafeExternalUrl(SITE_CONFIG.socialLinks.linkedin) && (
            <a
              href={SITE_CONFIG.socialLinks.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="profile-link-badge"
            >
              <Linkedin size={15} /> LinkedIn
            </a>
          )}
          {isSafeExternalUrl(SITE_CONFIG.websiteUrl) && (
            <a
              href={SITE_CONFIG.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="profile-link-badge"
            >
              <Globe size={15} /> Website
            </a>
          )}
        </div>

        <div className="profile-actions-strip">
          <Link className="button primary" to="/experience">
            <Briefcase size={16} /> Team Background
          </Link>
          <Link className="button secondary" to="/contact">
            Work with us <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  )
}

export function NotFound() {
  return (
    <section className="page-section not-found">
      <p className="eyebrow">404 — PAGE NOT FOUND</p>
      <h1 className="page-title">
        This page <span>isn&apos;t here.</span>
      </h1>
      <p className="page-intro" style={{ marginBottom: '20px' }}>
        The page you requested may have moved or does not exist.
      </p>
      <Link className="button primary" to="/">
        Return home <ArrowUpRight size={16} />
      </Link>
    </section>
  )
}
