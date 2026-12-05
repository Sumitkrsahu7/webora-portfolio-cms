import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, CheckCircle2, MessageSquarePlus, Quote, Sparkles } from 'lucide-react'
import {
  ApiRequestError,
  assetUrl,
  getTestimonials,
  submitPublicTestimonial,
  subscribeApiCache,
  type Testimonial,
} from '../api'
import { BRAND } from '../config/brand'
import { Magnetic, Reveal, SpotlightCard, TextReveal } from '../motion'

interface ReviewFormState {
  name: string
  role: string
  company: string
  projectTitle: string
  content: string
  hpField: string
}

export default function Reviews() {
  const [reviews, setReviews] = useState<Testimonial[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(() => window.location.hash === '#write-review')

  const [form, setForm] = useState<ReviewFormState>({
    name: '',
    role: '',
    company: '',
    projectTitle: '',
    content: '',
    hpField: '',
  })
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof ReviewFormState, string>>>({})
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    getTestimonials({ skipCache: true })
      .then((list) => {
        if (active) setReviews(list.filter((item) => item.published))
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })

    const unsub = subscribeApiCache<Testimonial[]>('/public/testimonials', (list) => {
      if (active) setReviews(list.filter((item) => item.published))
    })

    return () => {
      active = false
      unsub()
    }
  }, [])

  function handleChange(
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setError('')
    setSuccess('')
    if (name in fieldErrors) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }))
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const nextErrors: Partial<Record<keyof ReviewFormState, string>> = {}
    const trimmedName = form.name.trim()
    const trimmedContent = form.content.trim()

    if (!trimmedName) nextErrors.name = 'Please enter your name.'
    else if (trimmedName.length > 160) nextErrors.name = 'Name cannot exceed 160 characters.'

    if (trimmedContent.length < 10) {
      nextErrors.content = 'Please write at least 10 characters about your experience.'
    } else if (trimmedContent.length > 2000) {
      nextErrors.content = 'Review cannot exceed 2000 characters.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      setError('Please fix the highlighted fields before publishing.')
      return
    }

    setSubmitting(true)
    setError('')
    setSuccess('')

    try {
      const created = await submitPublicTestimonial({
        name: trimmedName,
        role: form.role.trim() || undefined,
        company: form.company.trim() || undefined,
        projectTitle: form.projectTitle.trim() || undefined,
        content: trimmedContent,
        hpField: form.hpField || undefined,
      })

      setReviews((prev) => [created, ...prev])
      setSuccess('Thank you! Your review is now live on our profile.')
      setFieldErrors({})
      setForm({
        name: '',
        role: '',
        company: '',
        projectTitle: '',
        content: '',
        hpField: '',
      })
    } catch (err) {
      if (err instanceof ApiRequestError && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors({
          name: err.fieldErrors.name,
          role: err.fieldErrors.role,
          company: err.fieldErrors.company,
          projectTitle: err.fieldErrors.projectTitle,
          content: err.fieldErrors.content,
        })
      }
      setError(
        err instanceof Error ? err.message : 'Unable to submit your review. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="page-section reviews-page">
      <div className="reviews-hero-banner">
        <div>
          <p className="eyebrow">
            <Sparkles size={13} aria-hidden="true" /> CLIENT REVIEWS
          </p>
          <TextReveal
            text="Trusted by teams who value clarity and reliability."
            as="h1"
            className="about-hero-title"
            immediate
            accentLastWords={3}
          />
          <p className="page-intro">
            Read real feedback from businesses we have worked with—or share your own experience working with {BRAND.name}.
          </p>
          <div className="agency-hero-actions" style={{ marginTop: '22px' }}>
            <Magnetic strength={0.14}>
              <button
                type="button"
                className="button primary"
                onClick={() => setShowForm((prev) => !prev)}
              >
                <MessageSquarePlus size={16} aria-hidden="true" />
                {showForm ? 'Hide Review Form' : 'Write a Review'}
              </button>
            </Magnetic>
            <Link className="button secondary" to="/request-quote">
              Start a Project <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>

        <aside className="reviews-summary-card" aria-label="Review summary">
          <span className="eyebrow" style={{ marginBottom: 4 }}>VERIFIED FEEDBACK</span>
          <strong>{reviews.length}</strong>
          <p>Published client {reviews.length === 1 ? 'review' : 'reviews'} across websites, stores, and custom apps.</p>
        </aside>
      </div>

      {showForm && (
        <div id="write-review" className="review-submit-panel">
          <div className="review-submit-head">
            <div>
              <h2>Share your experience with {BRAND.name}</h2>
              <p>Your review is published directly to our client feedback showcase.</p>
            </div>
          </div>

          <form className="contact-form" onSubmit={handleSubmit} noValidate>
            <div className="hp-field" aria-hidden="true">
              <label htmlFor="review-hp">Leave this field empty</label>
              <input
                id="review-hp"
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
                <label htmlFor="review-name">Your name *</label>
                <input
                  id="review-name"
                  name="name"
                  type="text"
                  placeholder="e.g. Aarav Mehta"
                  value={form.name}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.name)}
                  required
                />
                {fieldErrors.name && <span className="field-error-text">{fieldErrors.name}</span>}
              </div>

              <div className="contact-field">
                <label htmlFor="review-role">Your role</label>
                <input
                  id="review-role"
                  name="role"
                  type="text"
                  placeholder="e.g. Founder, Operations Lead"
                  value={form.role}
                  onChange={handleChange}
                />
              </div>

              <div className="contact-field">
                <label htmlFor="review-company">Company / Organization</label>
                <input
                  id="review-company"
                  name="company"
                  type="text"
                  placeholder="e.g. Northstar Retail"
                  value={form.company}
                  onChange={handleChange}
                />
              </div>

              <div className="contact-field">
                <label htmlFor="review-project">Project or service</label>
                <input
                  id="review-project"
                  name="projectTitle"
                  type="text"
                  placeholder="e.g. E-Commerce Storefront"
                  value={form.projectTitle}
                  onChange={handleChange}
                />
              </div>

              <div className="contact-field contact-field-full">
                <label htmlFor="review-content">Your review *</label>
                <textarea
                  id="review-content"
                  name="content"
                  rows={4}
                  placeholder="Tell future clients what it was like working with our team and what improved for your business..."
                  value={form.content}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.content)}
                  required
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                  {fieldErrors.content ? (
                    <span className="field-error-text">{fieldErrors.content}</span>
                  ) : (
                    <span style={{ fontSize: 12, color: 'var(--muted)' }}>Minimum 10 characters</span>
                  )}
                  <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                    {form.content.trim().length} / 2000
                  </span>
                </div>
              </div>
            </div>

            {error && <div className="form-feedback error">{error}</div>}
            {success && (
              <div className="form-feedback success">
                <CheckCircle2 size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                {success}
              </div>
            )}

            <button className="button primary contact-submit" type="submit" disabled={submitting}>
              {submitting ? 'Publishing review...' : 'Publish Review'}
            </button>
          </form>
        </div>
      )}

      {loading && (
        <div className="reviews-grid" aria-busy="true">
          {[1, 2, 3].map((i) => (
            <div className="review-card skeleton-shimmer" style={{ minHeight: '190px' }} key={i} />
          ))}
        </div>
      )}

      {!loading && reviews.length === 0 && (
        <div className="empty-state">
          No client reviews yet. Be the first to share your experience working with {BRAND.name}!
        </div>
      )}

      {!loading && reviews.length > 0 && (
        <div className="reviews-grid">
          {reviews.map((review, index) => (
            <Reveal
              key={review.id}
              variant="scale"
              delayMs={Math.min(index * 70, 350)}
              lazy={index >= 3}
            >
              <SpotlightCard className="review-card">
                <div className="review-quote-head">
                  <Quote size={18} />
                  {review.projectTitle && (
                    <span className="video-project-tag">{review.projectTitle}</span>
                  )}
                </div>
                <p className="review-body">&ldquo;{review.content}&rdquo;</p>
                <div className="review-author">
                  {review.avatarUrl ? (
                    <img
                      src={assetUrl(review.avatarUrl, 160)}
                      alt={review.name}
                      loading="lazy"
                      decoding="async"
                      width={40}
                      height={40}
                    />
                  ) : (
                    <div
                      className="team-avatar-fallback"
                      style={{ width: '40px', height: '40px', fontSize: '14px' }}
                    >
                      {review.name.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <strong>{review.name}</strong>
                    <span>
                      {[review.role, review.company].filter(Boolean).join(' · ') || 'Client'}
                    </span>
                  </div>
                </div>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      )}
    </section>
  )
}
