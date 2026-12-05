import { useEffect, useState } from 'react'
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
  FileText,
  Briefcase,
  MessageCircle,
  Clock,
  Phone,
} from 'lucide-react'
import {
  ApiRequestError,
  getSkills,
  getProfile,
  submitInquiry,
} from '../api'
import { BRAND } from '../config/brand'
import { Reveal, SpotlightCard } from '../motion'
import { INQUIRY_LIMITS, buildWhatsAppUrl, isSafeExternalUrl } from '../utils'
import type { Skill, SiteProfile } from '../api'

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
  const [skills, setSkills] = useState<Skill[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    getSkills()
      .then((data) => {
        if (active) {
          setSkills(
            data
              .filter((skill) => skill.published)
              .sort((a, b) => a.displayOrder - b.displayOrder),
          )
        }
      })
      .catch(() => {
        if (active) setError('Skills are temporarily unavailable.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const groups = skills.reduce<Record<string, Skill[]>>((result, skill) => {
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

      {loading && (
        <div className="skill-grid" aria-busy="true" aria-label="Loading capabilities">
          {[1, 2, 3, 4].map((i) => (
            <article className="skill-card skeleton-card" key={i}>
              <div className="skeleton-line skeleton-title skeleton-shimmer" style={{ width: '45%' }} />
              <div className="skeleton-line skeleton-shimmer" style={{ margin: '12px 0 16px' }} />
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <div className="skeleton-line skeleton-shimmer" style={{ width: '60px', height: '24px', borderRadius: '3px' }} />
                <div className="skeleton-line skeleton-shimmer" style={{ width: '75px', height: '24px', borderRadius: '3px' }} />
                <div className="skeleton-line skeleton-shimmer" style={{ width: '55px', height: '24px', borderRadius: '3px' }} />
              </div>
            </article>
          ))}
        </div>
      )}

      {error && <div className="empty-state error-state">{error}</div>}

      {!loading && !error && skills.length === 0 && (
        <div className="empty-state">
          Technical capabilities are being updated. Contact our team to discuss your stack requirements.
        </div>
      )}

      {!loading && !error && skills.length > 0 && (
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

export function Contact() {
  const [profile, setProfile] = useState<SiteProfile | null>(null)
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    hpField: '',
  })

  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string
    email?: string
    subject?: string
    message?: string
  }>({})

  useEffect(() => {
    let active = true
    getProfile()
      .then((data) => {
        if (active) setProfile(data)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  function handleChange(
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    const { name, value } = event.target
    setForm((previous) => ({ ...previous, [name]: value }))
    setSuccess('')
    setError('')
    if (name in fieldErrors) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }))
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const nextErrors: { name?: string; email?: string; subject?: string; message?: string } = {}
    const trimmedName = form.name.trim()
    const trimmedEmail = form.email.trim()
    const trimmedSubject = form.subject.trim()
    const trimmedMessage = form.message.trim()

    if (!trimmedName) nextErrors.name = 'Please enter your name.'
    else if (trimmedName.length > INQUIRY_LIMITS.nameMax) {
      nextErrors.name = `Name cannot exceed ${INQUIRY_LIMITS.nameMax} characters.`
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.'
    } else if (trimmedEmail.length > INQUIRY_LIMITS.emailMax) {
      nextErrors.email = `Email cannot exceed ${INQUIRY_LIMITS.emailMax} characters.`
    }
    if (!trimmedSubject) nextErrors.subject = 'Please enter a subject.'
    else if (trimmedSubject.length > INQUIRY_LIMITS.subjectMax) {
      nextErrors.subject = `Subject cannot exceed ${INQUIRY_LIMITS.subjectMax} characters.`
    }
    if (!trimmedMessage) nextErrors.message = 'Please enter your message.'
    else if (trimmedMessage.length > INQUIRY_LIMITS.messageMax) {
      nextErrors.message = `Message cannot exceed ${INQUIRY_LIMITS.messageMax} characters.`
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      setError('Please fix the highlighted fields before sending.')
      return
    }

    setSubmitting(true)
    setSuccess('')
    setError('')

    try {
      const ack = await submitInquiry({
        inquiryType: 'GENERAL',
        name: trimmedName,
        email: trimmedEmail,
        subject: trimmedSubject,
        message: trimmedMessage,
        hpField: form.hpField || undefined,
      })

      const refCode = ack.id ? ` (Reference: #${ack.id.slice(0, 8).toUpperCase()})` : ''
      setSuccess(
        `${
          ack.message ||
          'Your message has been submitted successfully. Our team will get back to you soon.'
        }${refCode}`,
      )

      setFieldErrors({})
      setForm({
        name: '',
        email: '',
        subject: '',
        message: '',
        hpField: '',
      })
    } catch (err) {
      if (err instanceof ApiRequestError && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors({
          name: err.fieldErrors.name,
          email: err.fieldErrors.email,
          subject: err.fieldErrors.subject,
          message: err.fieldErrors.message,
        })
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const [copiedEmail, setCopiedEmail] = useState(false)

  const QUICK_TOPICS = [
    { label: 'New Website', subject: 'New Business Website Inquiry' },
    { label: 'E-Commerce Store', subject: 'E-Commerce Storefront Inquiry' },
    { label: 'Custom Web App', subject: 'Custom Web App / Dashboard Inquiry' },
    { label: 'Redesign & Speed', subject: 'Website Redesign & Performance Audit' },
    { label: 'General Question', subject: 'General Project Question' },
  ]

  function handleSelectTopic(subject: string) {
    setForm((previous) => ({ ...previous, subject }))
    setSuccess('')
    setError('')
    setFieldErrors((prev) => ({ ...prev, subject: undefined }))
    const target = document.getElementById('contact-name')
    if (target) target.focus()
  }

  function handleCopyEmail(email: string) {
    navigator.clipboard?.writeText(email).then(() => {
      setCopiedEmail(true)
      window.setTimeout(() => setCopiedEmail(false), 2000)
    }).catch(() => {})
  }

  const primaryEmail = profile?.supportEmail?.trim() || profile?.email?.trim() || BRAND.email
  const phone = profile?.phone?.trim() || BRAND.phone
  const whatsappUrl = buildWhatsAppUrl(
    profile?.whatsappNumber || BRAND.whatsapp,
    `Hello ${BRAND.name} team, I have a question about your services.`,
  )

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
          description="Even if you only have a rough idea, feel free to reach out. Describe what your business needs in plain language and our team will help you figure out the simplest next step."
        />

        <aside className="contact-quick-hub" aria-label="Quick topic selector and direct contact">
          <div className="contact-quick-head">
            <span className="eyebrow" style={{ marginBottom: 0 }}>
              <Sparkles size={12} aria-hidden="true" /> QUICK START
            </span>
            <span className="contact-sla-pill">
              {profile?.responseSla || 'Replies within 24h'}
            </span>
          </div>

          <p className="contact-quick-label">
            Pick a topic to pre-fill your enquiry subject:
          </p>

          <div className="contact-topic-chips" role="group" aria-label="Enquiry topic presets">
            {QUICK_TOPICS.map((topic) => {
              const active = form.subject === topic.subject
              return (
                <button
                  key={topic.label}
                  type="button"
                  className={`contact-topic-chip ${active ? 'active' : ''}`}
                  onClick={() => handleSelectTopic(topic.subject)}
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

          <h2>Let&apos;s start a conversation.</h2>

          <p>
            You do not need everything figured out before messaging us. Tell us a little about your business and what kind of help you are looking for.
          </p>

          <form className="contact-form" onSubmit={handleSubmit} noValidate>
            <div className="hp-field" aria-hidden="true">
              <label htmlFor="contact-hp">Leave this field empty</label>
              <input
                id="contact-hp"
                name="hpField"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={form.hpField}
                onChange={handleChange}
              />
            </div>

            <div className="contact-form-grid">
              <div className="contact-field">
                <label htmlFor="contact-name">Your name *</label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  placeholder="Enter your name"
                  value={form.name}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.name)}
                  required
                />
                {fieldErrors.name && <span className="field-error-text">{fieldErrors.name}</span>}
              </div>

              <div className="contact-field">
                <label htmlFor="contact-email">Email address *</label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.email)}
                  required
                />
                {fieldErrors.email && <span className="field-error-text">{fieldErrors.email}</span>}
              </div>

              <div className="contact-field contact-field-full">
                <label htmlFor="contact-subject">Subject *</label>
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  placeholder="What would you like to discuss?"
                  value={form.subject}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.subject)}
                  required
                />
                {fieldErrors.subject && <span className="field-error-text">{fieldErrors.subject}</span>}
              </div>

              <div className="contact-field contact-field-full">
                <label htmlFor="contact-message">Your message *</label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={6}
                  placeholder="Tell our team about your project or requirements..."
                  value={form.message}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.message)}
                  required
                />
                {fieldErrors.message && <span className="field-error-text">{fieldErrors.message}</span>}
              </div>
            </div>

            {success && (
              <div className="contact-feedback success" role="status" aria-live="polite">
                {success}
              </div>
            )}

            {error && (
              <div className="contact-feedback error" role="alert" aria-live="polite">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="button primary contact-submit"
              disabled={submitting}
            >
              {submitting ? 'Sending message...' : 'Send message'}
              {!submitting && <ArrowUpRight size={16} />}
            </button>

            <p className="form-consent-note">
              By submitting this form, you agree to our{' '}
              <Link to="/privacy-policy">Privacy Policy</Link> and{' '}
              <Link to="/terms">Engagement Terms</Link>.
            </p>
          </form>
        </div>

        <aside className="quote-sidebar">
          <div className="quote-aside-card">
            <h3>What happens next?</h3>
            <ul className="quote-steps-list">
              <li>1. We receive your enquiry with a reference code.</li>
              <li>2. We review your goals—no technical jargon needed.</li>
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
              {phone && (
                <a className="contact-channel-item" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
                  <Phone size={16} />
                  <span>{phone}</span>
                </a>
              )}
              {(profile?.responseSla || profile?.businessHours) && (
                <div className="quote-sla-box">
                  <Clock size={16} />
                  <div>
                    {profile?.responseSla && <p>{profile.responseSla}</p>}
                    {profile?.businessHours && <small>{profile.businessHours}</small>}
                  </div>
                </div>
              )}
            </div>
          </div>

          {whatsappUrl && (
            <div className="quote-aside-card whatsapp-aside">
              <h3>WhatsApp Business Chat</h3>
              <p>Connect quickly on WhatsApp with our team for project questions or consultations.</p>
              <a
                className="button secondary whatsapp-btn"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={16} />
                Chat on WhatsApp
                <ArrowUpRight size={15} />
              </a>
            </div>
          )}

          <div className="quote-aside-card">
            <h3>Need a full estimate?</h3>
            <p>Use our guided Request a Quote form to select a pricing tier, budget, and timeline.</p>
            <Link className="button primary" to="/request-quote">
              Request a Quote <ArrowUpRight size={15} />
            </Link>
          </div>
        </aside>
      </div>
    </section>
  )
}

export function Profile() {
  const [profile, setProfile] = useState<SiteProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    getProfile()
      .then((data) => {
        if (active) setProfile(data)
      })
      .catch(() => {
        if (active) setProfile(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const name = BRAND.name
  const headline = profile?.headline?.trim() || BRAND.tagline
  const bio = profile?.bio?.trim() || BRAND.description
  const location = profile?.location?.trim() || BRAND.location
  const email = profile?.email?.trim() || BRAND.email

  if (loading) {
    return (
      <section className="page-section profile-page" aria-busy="true">
        <div className="skeleton-line skeleton-title skeleton-shimmer" style={{ width: '40%', height: '32px' }} />
        <div className="skeleton-line skeleton-shimmer" style={{ width: '60%', height: '18px', marginTop: '12px' }} />
        <div className="profile-detail-card skeleton-shimmer" style={{ height: '240px', marginTop: '24px' }} />
      </section>
    )
  }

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
          {isSafeExternalUrl(profile?.githubUrl) && (
            <a
              href={profile!.githubUrl!.trim()}
              target="_blank"
              rel="noopener noreferrer"
              className="profile-link-badge"
            >
              <Github size={15} /> GitHub
            </a>
          )}
          {isSafeExternalUrl(profile?.linkedinUrl) && (
            <a
              href={profile!.linkedinUrl!.trim()}
              target="_blank"
              rel="noopener noreferrer"
              className="profile-link-badge"
            >
              <Linkedin size={15} /> LinkedIn
            </a>
          )}
          {isSafeExternalUrl(profile?.websiteUrl) && (
            <a
              href={profile!.websiteUrl!.trim()}
              target="_blank"
              rel="noopener noreferrer"
              className="profile-link-badge"
            >
              <Globe size={15} /> Website
            </a>
          )}
        </div>

        <div className="profile-actions-strip">
          <Link className="button primary" to="/resume">
            <FileText size={16} /> Capability Summary
          </Link>
          <Link className="button secondary" to="/experience">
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
      <Link className="button primary" to="/">
        Return home <ArrowUpRight size={16} />
      </Link>
    </section>
  )
}
