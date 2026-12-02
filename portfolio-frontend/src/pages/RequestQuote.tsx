import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react'
import {
  ApiRequestError,
  getPricingPackages,
  getProfile,
  getServices,
  submitInquiry,
} from '../api'
import type { PricingPackage, ServiceItem, SiteProfile } from '../api'
import { BRAND } from '../config/brand'
import { Reveal, TextReveal } from '../motion'
import {
  INQUIRY_LIMITS,
  buildQuoteSubject,
  buildWhatsAppUrl,
  validateQuoteForm,
} from '../utils'

const BUDGET_OPTIONS = [
  '₹4,000 (Static Website)',
  '₹5,000 – ₹6,000 (Business Website)',
  '₹8,000 – ₹10,000 (Advanced Website)',
  '₹10,000 – ₹25,000',
  '₹25,000+ (Custom Software / E-Commerce)',
  'Need Consultation',
]

const TIMELINE_OPTIONS = [
  'Urgent (1 – 2 weeks)',
  'Standard (2 – 4 weeks)',
  'Flexible (1 – 2 months)',
  'Ongoing / Retainer',
]

export default function RequestQuotePage() {
  const [searchParams] = useSearchParams()
  const initialPackage = searchParams.get('package') || ''
  const initialService = searchParams.get('service') || ''

  const [packages, setPackages] = useState<PricingPackage[]>([])
  const [services, setServices] = useState<ServiceItem[]>([])
  const [profile, setProfile] = useState<SiteProfile | null>(null)

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    companyName: '',
    projectCategory: initialService,
    selectedPackage: initialPackage,
    budgetRange: '',
    targetTimeline: 'Standard (2 – 4 weeks)',
    preferredContactMethod: 'EMAIL' as 'EMAIL' | 'WHATSAPP' | 'PHONE',
    websiteOrReferenceUrl: '',
    projectRequirements: '',
    hpField: '',
  })

  const [submitting, setSubmitting] = useState(false)
  const [submittedAck, setSubmittedAck] = useState('')
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({})

  useEffect(() => {
    let active = true
    Promise.allSettled([getPricingPackages(), getServices(), getProfile()]).then(
      ([pkgRes, svcRes, profRes]) => {
        if (!active) return
        if (pkgRes.status === 'fulfilled') {
          setPackages(
            pkgRes.value
              .filter((p) => p.published)
              .sort((a, b) => a.displayOrder - b.displayOrder),
          )
        }
        if (svcRes.status === 'fulfilled') {
          setServices(
            svcRes.value
              .filter((s) => s.published)
              .sort((a, b) => a.displayOrder - b.displayOrder),
          )
        }
        if (profRes.status === 'fulfilled') {
          setProfile(profRes.value)
        }
      },
    )
    return () => {
      active = false
    }
  }, [])

  // Pre-match URL params (?package= or ?service=) once CMS records load
  useEffect(() => {
    if (initialPackage && packages.length > 0) {
      const match = packages.find(
        (p) =>
          p.slug?.toLowerCase() === initialPackage.toLowerCase() ||
          p.name.toLowerCase() === initialPackage.toLowerCase(),
      )
      if (match) {
        setForm((prev) => ({
          ...prev,
          selectedPackage: match.name,
          budgetRange: prev.budgetRange || match.priceLabel,
        }))
      }
    }
  }, [initialPackage, packages])

  useEffect(() => {
    if (initialService && services.length > 0) {
      const match = services.find(
        (s) =>
          s.slug?.toLowerCase() === initialService.toLowerCase() ||
          s.title.toLowerCase() === initialService.toLowerCase(),
      )
      if (match) {
        setForm((prev) => ({
          ...prev,
          projectCategory: match.title,
        }))
      }
    }
  }, [initialService, services])

  const whatsappHref = useMemo(() => {
    const context = form.selectedPackage || form.projectCategory || 'a software project'
    return buildWhatsAppUrl(
      profile?.whatsappNumber || BRAND.whatsapp,
      `Hi ${BRAND.name} team, I would like a quote for ${context}.`,
    )
  }, [profile?.whatsappNumber, form.selectedPackage, form.projectCategory])

  function handleChange(
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setError('')
    setSubmittedAck('')
    if (name in fieldErrors) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }))
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const nextErrors = validateQuoteForm(form)

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      setError('Please fix the highlighted fields before submitting.')
      return
    }

    setSubmitting(true)
    setError('')
    setSubmittedAck('')

    const selectedPkg = form.selectedPackage.trim() || undefined
    const projectCat = form.projectCategory.trim() || undefined
    const trimmedRequirements = form.projectRequirements.trim()

    try {
      const ack = await submitInquiry({
        inquiryType: 'QUOTE',
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        companyName: form.companyName.trim() || undefined,
        projectCategory: projectCat,
        selectedPackage: selectedPkg,
        budgetRange: form.budgetRange || undefined,
        targetTimeline: form.targetTimeline || undefined,
        preferredContactMethod: form.preferredContactMethod,
        websiteOrReferenceUrl: form.websiteOrReferenceUrl.trim() || undefined,
        projectRequirements: trimmedRequirements,
        message: trimmedRequirements,
        subject: buildQuoteSubject(selectedPkg, projectCat),
        hpField: form.hpField || undefined,
      })

      const refCode = ack.id ? ` (Reference: #${ack.id.slice(0, 8).toUpperCase()})` : ''
      setSubmittedAck(
        `${
          ack.message ||
          'Your quote request has been received. Our team will review your scope and follow up shortly.'
        }${refCode}`,
      )
      setFieldErrors({})
      setForm({
        name: '',
        email: '',
        phone: '',
        companyName: '',
        projectCategory: '',
        selectedPackage: '',
        budgetRange: '',
        targetTimeline: 'Standard (2 – 4 weeks)',
        preferredContactMethod: 'EMAIL',
        websiteOrReferenceUrl: '',
        projectRequirements: '',
        hpField: '',
      })
    } catch (err) {
      if (err instanceof ApiRequestError && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors(err.fieldErrors)
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit your quote request. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="page-section">
      <div className="page-heading">
        <p className="eyebrow">PROJECT ESTIMATE & CONSULTATION</p>
        <TextReveal
          text="Request a tailored project quote."
          as="h1"
          className="page-title"
          immediate
          accentLastWords={2}
        />
        <Reveal delayMs={140} immediate>
          <p className="page-intro">
            You do not need a technical specification to start. Tell us what your business needs in everyday language, and our team will respond with a clear scope and next steps.
          </p>
        </Reveal>
      </div>

      <div className="quote-layout">
        <div className="contact-card quote-form-card">
          <div className="quote-form-head">
            <ShieldCheck size={24} />
            <div>
              <h2>Project Brief</h2>
              <p>Fields marked * help us prepare an accurate estimate on the first reply.</p>
            </div>
          </div>

          <form className="contact-form" onSubmit={handleSubmit}>
            {/* Honeypot input hidden from visual and keyboard users */}
            <div className="hp-field" aria-hidden="true">
              <label htmlFor="quote-hp">Leave this blank</label>
              <input
                id="quote-hp"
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
                <label htmlFor="quote-name">Full name *</label>
                <input
                  id="quote-name"
                  name="name"
                  type="text"
                  maxLength={INQUIRY_LIMITS.nameMax}
                  placeholder="Your name"
                  value={form.name}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.name)}
                  required
                />
                {fieldErrors.name && <span className="field-error-text">{fieldErrors.name}</span>}
              </div>

              <div className="contact-field">
                <label htmlFor="quote-email">Business or personal email *</label>
                <input
                  id="quote-email"
                  name="email"
                  type="email"
                  maxLength={INQUIRY_LIMITS.emailMax}
                  placeholder="you@company.com"
                  value={form.email}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.email)}
                  required
                />
                {fieldErrors.email && <span className="field-error-text">{fieldErrors.email}</span>}
              </div>

              <div className="contact-field">
                <label htmlFor="quote-phone">Phone / WhatsApp</label>
                <input
                  id="quote-phone"
                  name="phone"
                  type="tel"
                  maxLength={INQUIRY_LIMITS.phoneMax}
                  placeholder="+91 98765 43210"
                  value={form.phone}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.phone)}
                />
                {fieldErrors.phone && <span className="field-error-text">{fieldErrors.phone}</span>}
              </div>

              <div className="contact-field">
                <label htmlFor="quote-company">Company / Organization</label>
                <input
                  id="quote-company"
                  name="companyName"
                  type="text"
                  maxLength={INQUIRY_LIMITS.companyNameMax}
                  placeholder="Optional company name"
                  value={form.companyName}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.companyName)}
                />
                {fieldErrors.companyName && (
                  <span className="field-error-text">{fieldErrors.companyName}</span>
                )}
              </div>

              <div className="contact-field">
                <label htmlFor="quote-category">Service / Solution type</label>
                <select
                  id="quote-category"
                  name="projectCategory"
                  value={form.projectCategory}
                  onChange={handleChange}
                >
                  <option value="">Select service category</option>
                  {services.map((svc) => (
                    <option key={svc.id} value={svc.title}>
                      {svc.title}
                    </option>
                  ))}
                  <option value="Custom Software / Web App">Custom Software / Web App</option>
                  <option value="Maintenance & Redesign">Maintenance & Redesign</option>
                </select>
              </div>

              <div className="contact-field">
                <label htmlFor="quote-package">Pricing tier (optional)</label>
                <select
                  id="quote-package"
                  name="selectedPackage"
                  value={form.selectedPackage}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.selectedPackage)}
                >
                  <option value="">Not decided / Custom scope</option>
                  {packages.map((pkg) => (
                    <option key={pkg.id} value={pkg.name}>
                      {`${pkg.name} (${pkg.priceLabel})`}
                    </option>
                  ))}
                  {form.selectedPackage &&
                    !packages.some((pkg) => pkg.name === form.selectedPackage) && (
                      <option value={form.selectedPackage}>{form.selectedPackage}</option>
                    )}
                </select>
                {fieldErrors.selectedPackage && (
                  <span className="field-error-text">{fieldErrors.selectedPackage}</span>
                )}
              </div>

              <div className="contact-field">
                <label htmlFor="quote-budget">Estimated budget</label>
                <select
                  id="quote-budget"
                  name="budgetRange"
                  value={form.budgetRange}
                  onChange={handleChange}
                >
                  <option value="">Select budget range</option>
                  {BUDGET_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="contact-field">
                <label htmlFor="quote-timeline">Target timeline</label>
                <select
                  id="quote-timeline"
                  name="targetTimeline"
                  value={form.targetTimeline}
                  onChange={handleChange}
                >
                  {TIMELINE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="contact-field">
                <label htmlFor="quote-contact-method">Preferred reply channel</label>
                <select
                  id="quote-contact-method"
                  name="preferredContactMethod"
                  value={form.preferredContactMethod}
                  onChange={handleChange}
                >
                  <option value="EMAIL">Email</option>
                  <option value="WHATSAPP">WhatsApp</option>
                  <option value="PHONE">Phone call</option>
                </select>
              </div>

              <div className="contact-field">
                <label htmlFor="quote-ref-url">Existing website or reference URL</label>
                <input
                  id="quote-ref-url"
                  name="websiteOrReferenceUrl"
                  type="url"
                  maxLength={INQUIRY_LIMITS.websiteOrReferenceUrlMax}
                  placeholder="https://example.com"
                  value={form.websiteOrReferenceUrl}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.websiteOrReferenceUrl)}
                />
                {fieldErrors.websiteOrReferenceUrl && (
                  <span className="field-error-text">{fieldErrors.websiteOrReferenceUrl}</span>
                )}
              </div>

              <div className="contact-field contact-field-full">
                <label htmlFor="quote-requirements">Tell us about your project in your own words *</label>
                <textarea
                  id="quote-requirements"
                  name="projectRequirements"
                  rows={5}
                  maxLength={INQUIRY_LIMITS.projectRequirementsMax}
                  placeholder="No technical terms needed—share what your business does, what you want your website or tool to help with, and any examples you like..."
                  value={form.projectRequirements}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.projectRequirements)}
                  required
                />
                {fieldErrors.projectRequirements && (
                  <span className="field-error-text">{fieldErrors.projectRequirements}</span>
                )}
              </div>
            </div>

            {submittedAck && (
              <div className="contact-feedback success" role="status" aria-live="polite">
                {submittedAck}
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
              {submitting ? 'Submitting quote request...' : 'Submit quote request'}
              {!submitting && <ArrowUpRight size={16} />}
            </button>

            <p className="form-consent-note">
              By submitting this request, you agree to our{' '}
              <Link to="/privacy-policy">Privacy Policy</Link> and{' '}
              <Link to="/terms">Engagement Terms</Link>.
            </p>
          </form>
        </div>

        <aside className="quote-sidebar">
          <div className="quote-aside-card">
            <h3>What happens after you contact {BRAND.shortName}?</h3>
            <ul className="quote-steps-list">
              <li>
                <CheckCircle2 size={16} />
                <span><strong>1. We receive your enquiry</strong> and show a reference code for your records.</span>
              </li>
              <li>
                <CheckCircle2 size={16} />
                <span><strong>2. We understand your requirements</strong> in plain business terms—no technical jargon required.</span>
              </li>
              <li>
                <CheckCircle2 size={16} />
                <span><strong>3. We discuss a suitable approach</strong> matched to your goals and budget.</span>
              </li>
              <li>
                <CheckCircle2 size={16} />
                <span><strong>4. We share the proposed scope &amp; next steps</strong> clearly before anything begins.</span>
              </li>
            </ul>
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

          {whatsappHref && (
            <div className="quote-aside-card whatsapp-aside">
              <h3>Prefer WhatsApp?</h3>
              <p>Start a quick conversation directly with our team before sharing a full brief.</p>
              <a
                className="button secondary whatsapp-btn"
                href={whatsappHref}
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
            <h3>Comparing packages?</h3>
            <p>Review our transparent INR starting tiers and support policy before finalizing your budget.</p>
            <Link className="text-link" to="/pricing">
              View pricing & support policy <ArrowUpRight size={14} />
            </Link>
          </div>
        </aside>
      </div>
    </section>
  )
}
