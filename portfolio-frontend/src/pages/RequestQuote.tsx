import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react'
import {
  SITE_CONFIG,
  getPublishedPricingPackages,
  getPublishedServices,
} from '../content'
import { BRAND } from '../config/brand'
import { Reveal, TextReveal } from '../motion'
import { buildEmailUrl, buildWhatsAppUrl } from '../utils/contact'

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

  const packages = getPublishedPricingPackages()
  const services = getPublishedServices()

  const [projectCategory, setProjectCategory] = useState(initialService)
  const [selectedPackage, setSelectedPackage] = useState(initialPackage)
  const [budgetRange, setBudgetRange] = useState('')
  const [targetTimeline, setTargetTimeline] = useState('Standard (2 – 4 weeks)')
  const [notes, setNotes] = useState('')

  const composedMessage = useMemo(() => {
    const lines = [
      `Hello ${BRAND.name} team, I would like to discuss a project.`,
      projectCategory ? `Service / Category: ${projectCategory}` : null,
      selectedPackage ? `Package Interest: ${selectedPackage}` : null,
      budgetRange ? `Estimated Budget: ${budgetRange}` : null,
      targetTimeline ? `Target Timeline: ${targetTimeline}` : null,
      notes.trim() ? `Project Notes: ${notes.trim()}` : null,
    ].filter(Boolean)
    return lines.join('\n')
  }, [projectCategory, selectedPackage, budgetRange, targetTimeline, notes])

  const whatsappUrl = buildWhatsAppUrl(composedMessage)
  const emailSubject = projectCategory
    ? `${projectCategory} Project Enquiry — ${BRAND.name}`
    : `Project Scope & Estimate Enquiry — ${BRAND.name}`
  const emailUrl = buildEmailUrl(
    emailSubject,
    `${composedMessage}\n\nYour Name:\nBusiness Name:\nPhone / WhatsApp:`,
  )

  return (
    <section className="page-section quote-page">
      <div className="page-heading">
        <p className="eyebrow">PROJECT SCOPE &amp; DIRECT CONTACT</p>
        <TextReveal
          text="Outline your goals and message us directly."
          as="h1"
          className="page-title"
          immediate
          accentLastWords={3}
        />
        <Reveal delayMs={140} immediate>
          <p className="page-intro">
            Select your service, preferred tier, and timeline below to pre-fill a clear WhatsApp or email message for our team—nothing is stored on this site.
          </p>
        </Reveal>
      </div>

      <div className="quote-layout">
        <div className="contact-card">
          <ShieldCheck size={28} />
          <h2>Build Your Project Brief</h2>
          <p>
            Pick the options that match your project. Your selections automatically update the WhatsApp and Email buttons below.
          </p>

          <div className="contact-form-grid" style={{ marginTop: '18px' }}>
            <div className="contact-field">
              <label htmlFor="scope-service">Project Type / Service</label>
              <select
                id="scope-service"
                value={projectCategory}
                onChange={(e) => setProjectCategory(e.target.value)}
              >
                <option value="">Not sure yet / General consultation</option>
                {services.map((svc) => (
                  <option key={svc.id} value={svc.title}>
                    {svc.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="contact-field">
              <label htmlFor="scope-package">Interested Package</label>
              <select
                id="scope-package"
                value={selectedPackage}
                onChange={(e) => setSelectedPackage(e.target.value)}
              >
                <option value="">Recommend the right tier</option>
                {packages.map((pkg) => (
                  <option key={pkg.id} value={`${pkg.name} (${pkg.priceLabel})`}>
                    {pkg.name} ({pkg.priceLabel})
                  </option>
                ))}
              </select>
            </div>

            <div className="contact-field">
              <label htmlFor="scope-budget">Estimated Budget Range (INR)</label>
              <select
                id="scope-budget"
                value={budgetRange}
                onChange={(e) => setBudgetRange(e.target.value)}
              >
                <option value="">Select budget range</option>
                {BUDGET_OPTIONS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="contact-field">
              <label htmlFor="scope-timeline">Target Launch Timeline</label>
              <select
                id="scope-timeline"
                value={targetTimeline}
                onChange={(e) => setTargetTimeline(e.target.value)}
              >
                {TIMELINE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="contact-field" style={{ marginTop: '14px' }}>
            <label htmlFor="scope-notes">Optional Project Notes</label>
            <textarea
              id="scope-notes"
              rows={4}
              placeholder="Briefly describe your business, key pages or features needed, or any reference links..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="hero-actions" style={{ marginTop: '22px', flexWrap: 'wrap', gap: '12px' }}>
            <a
              className="button primary whatsapp-btn"
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={16} />
              Send Brief via WhatsApp
              <ArrowUpRight size={15} />
            </a>

            <a className="button secondary" href={emailUrl}>
              <Mail size={16} />
              Send Brief via Email
            </a>
          </div>

          <p className="form-legal-note" style={{ marginTop: '16px' }}>
            Direct messaging only—no personal data is stored on this website. Review our{' '}
            <Link to="/privacy-policy">Privacy Policy</Link> and{' '}
            <Link to="/terms">Engagement Terms</Link>.
          </p>
        </div>

        <aside className="quote-sidebar">
          <div className="quote-aside-card">
            <h3>What happens next?</h3>
            <ul className="quote-steps-list">
              <li>
                <CheckCircle2 size={15} /> You send your pre-filled brief directly on WhatsApp or email.
              </li>
              <li>
                <CheckCircle2 size={15} /> Our team reviews your goals and asks any clarifying questions.
              </li>
              <li>
                <CheckCircle2 size={15} /> We share a clear INR scope, milestone plan, and realistic timeline.
              </li>
            </ul>
          </div>

          <div className="quote-aside-card">
            <h3>Direct Channels</h3>
            <div className="contact-channels-list">
              <a className="contact-channel-item" href={`mailto:${SITE_CONFIG.contactEmail}`}>
                <Mail size={16} />
                <span>{SITE_CONFIG.contactEmail}</span>
              </a>
              <a
                className="contact-channel-item"
                href={buildWhatsAppUrl()}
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
              <div className="quote-sla-box">
                <Clock size={16} />
                <div>
                  <p>{SITE_CONFIG.responseSla}</p>
                  <small>{SITE_CONFIG.businessHours}</small>
                </div>
              </div>
            </div>
          </div>

          <div className="quote-aside-card">
            <h3>Prefer to compare packages first?</h3>
            <p>Review our transparent INR starting tiers and 45-day post-deploy support policy.</p>
            <Link className="button secondary" to="/pricing">
              View INR Pricing <ArrowUpRight size={15} />
            </Link>
          </div>
        </aside>
      </div>
    </section>
  )
}
