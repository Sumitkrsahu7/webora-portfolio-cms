import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, CheckCircle2, Clock, HelpCircle, Users } from 'lucide-react'
import { getService, getServices, type ServiceItem } from '../api'
import CtaBand from '../components/CtaBand'
import ProcessSection from '../components/ProcessSection'
import { BRAND } from '../config/brand'
import { getServiceEducation } from '../data/serviceEducation'
import { setDocumentSeo } from '../hooks/useRouteSeo'
import { Magnetic, Reveal, SpotlightCard, TextReveal } from '../motion'
import { parseJsonStringList, resolveServiceIcon } from './Services'

export default function ServiceDetail() {
  const { slug } = useParams<{ slug: string }>()
  const [service, setService] = useState<ServiceItem | null>(null)
  const [allServices, setAllServices] = useState<ServiceItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!slug) {
      setError('Service not specified.')
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    setError('')

    getServices()
      .then((list) => {
        if (active) {
          setAllServices(
            list.filter((item) => item.published).sort((a, b) => a.displayOrder - b.displayOrder),
          )
        }
      })
      .catch(() => {})

    getService(slug)
      .then((data) => {
        if (active) {
          setService(data)
          setDocumentSeo({
            title: `${data.title} — ${BRAND.name}`,
            description: data.shortDescription || data.description,
          })
        }
      })
      .catch(async () => {
        try {
          const all = await getServices()
          const normalizedSlug = slug.trim().toLowerCase()
          const matched = all.find(
            (item) =>
              item.published &&
              (item.slug?.trim().toLowerCase() === normalizedSlug || item.id === slug),
          )
          if (active) {
            if (matched) {
              setService(matched)
              setDocumentSeo({
                title: `${matched.title} — ${BRAND.name}`,
                description: matched.shortDescription || matched.description,
              })
            } else {
              setError('The requested service could not be found.')
            }
          }
        } catch {
          if (active) setError('Unable to load service details.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [slug])

  if (loading) {
    return (
      <section className="page-section">
        <div className="empty-state">Loading service overview...</div>
      </section>
    )
  }

  if (error || !service) {
    return (
      <section className="page-section">
        <div className="empty-state error-state">{error || 'Service not found.'}</div>
        <Link className="button secondary" to="/services" style={{ marginTop: '20px' }}>
          <ArrowLeft size={16} /> Back to Services
        </Link>
      </section>
    )
  }

  const Icon = resolveServiceIcon(service.icon)
  const cmsFeatures = parseJsonStringList(service.keyFeaturesJson)
  const cmsDeliverables = parseJsonStringList(service.deliverablesJson)
  const edu = getServiceEducation(service.slug, service.title)
  const inclusions = cmsDeliverables.length > 0 ? cmsDeliverables : edu.typicalDeliverables
  const relatedServices = allServices.filter((item) => item.id !== service.id).slice(0, 3)

  return (
    <>
      <section className="page-section service-detail-page">
        <Link className="back-link" to="/services">
          <ArrowLeft size={15} /> All Services
        </Link>

        {/* A. Service Hero */}
        <Reveal immediate>
          <div className="service-detail-hero">
            <div className="service-detail-hero-copy">
              <div className="service-detail-badge">
                <Icon size={18} />
                <span>{service.title.toUpperCase()}</span>
              </div>

              <TextReveal
                text={edu.customerHeadline}
                as="h1"
                className="service-detail-title"
                immediate
              />
              <p className="page-intro">
                {service.shortDescription || service.description}
              </p>

              <div className="agency-hero-actions" style={{ marginTop: '24px' }}>
                <Magnetic strength={0.14}>
                  <Link
                    className="button primary"
                    to={`/request-quote?service=${encodeURIComponent(service.title)}`}
                  >
                    Discuss {service.title} <ArrowUpRight size={16} />
                  </Link>
                </Magnetic>
                <Link className="button secondary" to="/pricing">
                  View Pricing Tiers
                </Link>
              </div>
            </div>

            <aside className="service-hero-panel" aria-label={`${service.title} overview`}>
              <div className="service-hero-panel-head">
                <span className="service-hero-panel-icon" aria-hidden="true">
                  <Icon size={20} />
                </span>
                <div>
                  <span className="eyebrow" style={{ marginBottom: 2 }}>DELIVERY BLUEPRINT</span>
                  <strong>{service.title}</strong>
                </div>
              </div>

              <div className="service-hero-metrics">
                <div className="service-hero-metric">
                  <span>TIMELINE</span>
                  <strong>{service.deliveryTimeline || '2–4 Weeks'}</strong>
                </div>
                <div className="service-hero-metric">
                  <span>SUPPORT</span>
                  <strong>45 Days Included</strong>
                </div>
                <div className="service-hero-metric">
                  <span>HANDOFF</span>
                  <strong>100% Ownership</strong>
                </div>
              </div>

              {inclusions.length > 0 && (
                <ul className="service-hero-highlights">
                  {inclusions.slice(0, 4).map((item) => (
                    <li key={item}>
                      <CheckCircle2 size={15} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </aside>
          </div>
        </Reveal>

        <div className="service-detail-layout">
          <div className="service-detail-main">
            {/* B. What is this service? */}
            <div className="service-detail-block">
              <h2>What is {service.title}?</h2>
              <p className="detail-prose">
                {service.overviewDetails || service.description}
              </p>
              <p className="detail-prose" style={{ marginTop: '12px' }}>
                {edu.plainExplanation}
              </p>
            </div>

            {service.targetAudience && (
              <div className="service-detail-block audience-box">
                <div className="audience-header">
                  <Users size={18} />
                  <h3>Who This Service Is Built For</h3>
                </div>
                <p>{service.targetAudience}</p>
              </div>
            )}

            {/* C & D. Why might your business need it & How it helps */}
            <div className="service-edu-grid">
              <Reveal>
                <div className="service-edu-panel">
                  <h2>Why your business might need it</h2>
                  <ul className="service-edu-list">
                    {edu.whyNeeded.map((reason) => (
                      <li key={reason}>
                        <CheckCircle2 size={16} />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>

              <Reveal delayMs={70}>
                <div className="service-edu-panel">
                  <h2>How it improves your business</h2>
                  <ul className="service-edu-list">
                    {edu.businessBenefits.map((benefit) => (
                      <li key={benefit}>
                        <CheckCircle2 size={16} />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            </div>

            {/* E. What can be included */}
            {cmsFeatures.length > 0 && (
              <div className="service-detail-block" style={{ marginTop: '24px' }}>
                <h2>Key Capabilities</h2>
                <ul className="service-checklist">
                  {cmsFeatures.map((item) => (
                    <li key={item}>
                      <CheckCircle2 size={17} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="service-detail-block" style={{ marginTop: '24px' }}>
              <h2>What Can Be Included</h2>
              <ul className="service-checklist">
                {inclusions.map((item) => (
                  <li key={item}>
                    <CheckCircle2 size={17} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* G. What we'll need from you */}
            <div className="service-detail-block" style={{ marginTop: '24px' }}>
              <h2>What we will need from you</h2>
              <p className="detail-prose">
                You do not need everything prepared before reaching out. When we get started, these simple details help us move quickly:
              </p>
              <ul className="service-checklist" style={{ marginTop: '14px' }}>
                {edu.clientInputs.map((input) => (
                  <li key={input}>
                    <CheckCircle2 size={17} />
                    <span>{input}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Scope & Pricing Considerations */}
            <div className="service-detail-block" style={{ marginTop: '24px' }}>
              <h2>What affects scope &amp; what stays separate</h2>
              <ul className="service-checklist">
                {edu.scopeConsiderations.map((note) => (
                  <li key={note}>
                    <CheckCircle2 size={17} />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* H. Service-specific FAQs */}
            {edu.faqs.length > 0 && (
              <div className="service-detail-block" style={{ marginTop: '24px' }}>
                <h2>Common Questions About {service.title}</h2>
                <div className="service-edu-list">
                  {edu.faqs.map((faq) => (
                    <div key={faq.question} className="service-edu-panel" style={{ padding: '18px' }}>
                      <h3 style={{ margin: '0 0 8px', fontSize: '16.5px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-bright)' }}>
                        <HelpCircle size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                        {faq.question}
                      </h3>
                      <p>{faq.answer}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* I. Related Services */}
            {relatedServices.length > 0 && (
              <div className="service-detail-block" style={{ marginTop: '28px' }}>
                <h2>Related Services</h2>
                <div className="related-services-grid">
                  {relatedServices.map((rel) => (
                    <Link
                      key={rel.id}
                      to={`/services/${rel.slug || rel.id}`}
                      className="related-service-link"
                    >
                      <span>{rel.title}</span>
                      <ArrowUpRight size={16} />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <aside className="service-detail-sidebar">
            <Reveal delayMs={120}>
              <SpotlightCard as="div" className="service-summary-card">
                <p className="eyebrow">ENGAGEMENT SNAPSHOT</p>

                {service.startingPriceLabel && (
                  <div className="snapshot-row">
                    <span>Starting Investment</span>
                    <strong>{service.startingPriceLabel}</strong>
                  </div>
                )}

                {service.deliveryTimeline && (
                  <div className="snapshot-row">
                    <span>Typical Timeline</span>
                    <strong>
                      <Clock size={14} /> {service.deliveryTimeline}
                    </strong>
                  </div>
                )}

                <div className="snapshot-row">
                  <span>Included Post-Launch Support</span>
                  <strong>45 Days Post-Deploy Support</strong>
                </div>

                <div className="snapshot-actions">
                  <Magnetic strength={0.14}>
                    <Link
                      className="button primary full-btn"
                      to={`/request-quote?service=${encodeURIComponent(service.title)}`}
                    >
                      Request a Quote <ArrowUpRight size={16} />
                    </Link>
                  </Magnetic>
                  <Link className="button secondary full-btn" to="/pricing">
                    View INR Packages
                  </Link>
                </div>
              </SpotlightCard>
            </Reveal>
          </aside>
        </div>
      </section>

      {/* F. Our Process */}
      <ProcessSection />

      {/* J. Final CTA */}
      <CtaBand
        headline="Let's discuss the right solution for your business."
        accentWords={3}
        description={`Tell us what you are trying to achieve with ${service.title}, and our team will reply with a clear, plain-language plan.`}
        primaryTo={`/request-quote?service=${encodeURIComponent(service.title)}`}
      />
    </>
  )
}
