import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  Cloud,
  Code2,
  Database,
  Globe,
  Layers3,
  MonitorSmartphone,
  Palette,
  ShieldCheck,
  Smartphone,
  Wrench,
  Workflow,
  Clock,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  getServices,
  prefetchRouteData,
  prefetchService,
  subscribeApiCache,
  type ServiceItem,
} from '../api'
import ProcessSection from '../components/ProcessSection'
import GuidedProjectStarter from '../components/GuidedProjectStarter'
import { BRAND } from '../config/brand'
import { getServiceEducation } from '../data/serviceEducation'
import { Reveal, TextReveal } from '../motion'

const serviceIconMap: Record<string, LucideIcon> = {
  code: Code2,
  code2: Code2,
  software: Code2,
  development: Code2,
  monitorsmartphone: MonitorSmartphone,
  webdevelopment: MonitorSmartphone,
  smartphone: Smartphone,
  mobile: Smartphone,
  database: Database,
  layers: Layers3,
  layers3: Layers3,
  ecommerce: Layers3,
  architecture: Layers3,
  palette: Palette,
  design: Palette,
  uiux: Palette,
  shield: ShieldCheck,
  shieldcheck: ShieldCheck,
  security: ShieldCheck,
  cloud: Cloud,
  globe: Globe,
  website: Globe,
  workflow: Workflow,
  wrench: Wrench,
  maintenance: Wrench,
  support: Wrench,
}

export function resolveServiceIcon(iconName: string | null | undefined): LucideIcon {
  const key = iconName?.trim().toLowerCase().replace(/[^a-z0-9]/g, '') || ''
  return serviceIconMap[key] || Workflow
}

export function parseJsonStringList(raw?: string | null): string[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return parsed.map((v) => String(v).trim()).filter(Boolean)
    }
  } catch {
    return raw.split(/\r?\n/).map((v) => v.trim()).filter(Boolean)
  }
  return []
}

export default function Services() {
  const [services, setServices] = useState<ServiceItem[]>([])
  const [selectedServiceId, setSelectedServiceId] = useState<string>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getServices()
      .then((data) => {
        if (active) {
          setServices(
            data
              .filter((item) => item.published)
              .sort((a, b) => a.displayOrder - b.displayOrder)
          )
        }
      })
      .catch(() => {
        if (active) setError('Unable to load services. Please try again later.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    const unsub = subscribeApiCache<ServiceItem[]>('/public/services', (data) => {
      if (active) {
        setServices(
          data
            .filter((item) => item.published)
            .sort((a, b) => a.displayOrder - b.displayOrder)
        )
      }
    })

    return () => {
      active = false
      unsub()
    }
  }, [])

  return (
    <>
      <section className="page-section">
        <div className="page-heading">
          <p className="eyebrow">SERVICES &amp; SOLUTIONS</p>
          <TextReveal
            text="Clear digital services built around real business goals."
            as="h1"
            className="page-title"
            immediate
            accentLastWords={3}
          />
          <Reveal delayMs={150} immediate>
            <p className="page-intro">
              Every service is explained in plain language—who it is for, what problem it solves, and how it helps your business. Select any service to read the full guide.
            </p>
          </Reveal>
        </div>

        {loading && (
          <div className="services-page-grid" aria-busy="true">
            {[1, 2, 3, 4].map((i) => (
              <div className="service-business-card skeleton-shimmer" style={{ minHeight: '260px' }} key={i} />
            ))}
          </div>
        )}

        {error && <div className="empty-state error-state">{error}</div>}

        {!loading && !error && services.length === 0 && (
          <div className="empty-state">No published services are available yet.</div>
        )}

        {!loading && !error && services.length > 0 && (
          <>
            <div className="services-filter-bar" role="tablist" aria-label="Filter services">
              <button
                type="button"
                role="tab"
                aria-selected={selectedServiceId === 'all'}
                className={`services-filter-pill ${selectedServiceId === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedServiceId('all')}
              >
                All Services ({services.length})
              </button>
              {services.map((service, idx) => (
                <button
                  key={service.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedServiceId === service.id}
                  className={`services-filter-pill ${selectedServiceId === service.id ? 'active' : ''}`}
                  onClick={() => setSelectedServiceId(service.id)}
                >
                  <span>{String(idx + 1).padStart(2, '0')}</span> {service.title}
                </button>
              ))}
            </div>

            <div className="services-catalogue-list">
              {services
                .filter((service) => selectedServiceId === 'all' || service.id === selectedServiceId)
                .map((service) => {
                  const index = services.findIndex((s) => s.id === service.id)
                  const Icon = resolveServiceIcon(service.icon)
                  const edu = getServiceEducation(service.slug, service.title)
                  const features = parseJsonStringList(service.keyFeaturesJson).slice(0, 3)
                  const deliverables = features.length > 0 ? features : edu.typicalDeliverables.slice(0, 3)
                  const routeSlug = service.slug || service.id

                  return (
                    <Reveal
                      key={`${selectedServiceId}-${service.id}`}
                      variant="scale"
                      delayMs={index === 0 ? 0 : 80}
                      lazy
                      className="service-catalogue-row"
                    >
                  <div className="service-row-lead">
                    <div className="service-row-head">
                      <span className="service-row-num">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <div className="service-icon-box" aria-hidden="true">
                        <Icon size={20} />
                      </div>
                    </div>

                    <h2>{service.title}</h2>
                    <p>
                      {(service.shortDescription || service.description)
                        .replace(/Building responsive and user-friendly websites using modern web technologies/i, 'Get found on Google, build instant trust, and turn visitors into real client enquiries.')
                        .replace(/End-to-end web application development with modern frontend and backend technologies\.?/i, 'Complete customer-facing website and secure admin dashboard tailored to your daily operations.')
                        .replace(/\bwebora\b/gi, BRAND.name)}
                    </p>

                    <div className="editorial-work-context">
                      <strong>Who needs this:</strong>{' '}
                      {service.targetAudience || edu.whyNeeded[0]}
                    </div>
                  </div>

                  <div className="service-row-details">
                    <div>
                      <p className="eyebrow" style={{ marginBottom: '10px' }}>WHAT THIS IMPROVES</p>
                      <p style={{ margin: '0 0 14px', fontSize: '15px', color: 'var(--text-secondary)' }}>
                        {edu.businessBenefits[0]}
                      </p>

                      {deliverables.length > 0 && (
                        <ul className="service-feature-preview">
                          {deliverables.map((feat) => (
                            <li key={feat}>{feat}</li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div>
                      <div className="service-card-meta">
                        {service.startingPriceLabel && (
                          <span className="service-pill">{service.startingPriceLabel}</span>
                        )}
                        {service.deliveryTimeline && (
                          <span className="service-pill muted-pill">
                            <Clock size={12} /> {service.deliveryTimeline}
                          </span>
                        )}
                      </div>

                      <div className="service-card-actions">
                        <Link
                          className="button primary small-btn"
                          to={`/services/${routeSlug}`}
                          onPointerEnter={() => service.slug && prefetchService(service.slug)}
                          onFocus={() => service.slug && prefetchService(service.slug)}
                        >
                          {service.ctaLabel || 'Explore This Service'} <ArrowUpRight size={15} />
                        </Link>

                        <Link
                          className="text-link"
                          to={`/request-quote?service=${encodeURIComponent(service.title)}`}
                          onPointerEnter={() => prefetchRouteData('/request-quote')}
                        >
                          Request Quote
                        </Link>
                      </div>
                    </div>
                  </div>
                </Reveal>
              )
            })}
            </div>
          </>
        )}
      </section>

      <GuidedProjectStarter />
      <ProcessSection />
    </>
  )
}
