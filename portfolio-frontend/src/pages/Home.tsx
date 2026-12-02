import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Cloud,
  Code2,
  Database,
  Globe,
  Layers3,
  MonitorSmartphone,
  Palette,
  Quote,
  Settings,
  ShieldCheck,
  Smartphone,
  Workflow,
  Wrench,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import HeroVisual from '../components/HeroVisual'
import ProcessSection from '../components/ProcessSection'
import FaqSection from '../components/FaqSection'
import GuidedProjectStarter from '../components/GuidedProjectStarter'
import CtaBand from '../components/CtaBand'
import {
  assetUrl,
  getFeaturedProjects,
  getProfile,
  getProjectsPaged,
  getServices,
  getTestimonials,
  prefetchProject,
  prefetchRouteData,
  subscribeApiCache,
  type PageResponse,
  type ServiceItem,
  type SiteProfile,
  type Testimonial,
} from '../api'
import { BRAND } from '../config/brand'
import { Magnetic, Reveal, SpotlightCard, TextReveal } from '../motion'
import type { Project } from '../types'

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
  data: Database,
  palette: Palette,
  design: Palette,
  shieldcheck: ShieldCheck,
  security: ShieldCheck,
  cloud: Cloud,
  globe: Globe,
  web: Globe,
  settings: Settings,
  maintenance: Wrench,
  wrench: Wrench,
  workflow: Workflow,
  briefcase: Briefcase,
  layers: Layers3,
  layers3: Layers3,
}

function getServiceIcon(iconName: string | null): LucideIcon {
  const key = (iconName || '').replace(/[^a-z0-9]/gi, '').toLowerCase()
  return serviceIconMap[key] || Layers3
}

const PROBLEMS_SOLUTIONS = [
  {
    problem: 'Customers cannot easily find your business online',
    solution:
      'A clear, search-friendly website gives your business a reliable home where people can discover what you offer in seconds.',
  },
  {
    problem: 'Your current website feels outdated or hard to read on phones',
    solution:
      'Mobile-first layouts and clean typography make browsing, reading, and contacting you comfortable on any smartphone.',
  },
  {
    problem: 'Visitors look at your site but do not know what to do next',
    solution:
      'Structured service pages and clear inquiry paths guide customers naturally from exploring your work to starting a conversation.',
  },
  {
    problem: 'Daily tasks still depend on scattered messages and manual steps',
    solution:
      'Tailored web tools and organized forms capture inquiries and workflow details cleanly in one place.',
  },
  {
    problem: 'Your products or services are hard to explain over chat alone',
    solution:
      'Dedicated product catalogs, case studies, and plain-English service breakdowns help customers understand your value upfront.',
  },
]

const WHY_WEBORA = [
  {
    code: '01',
    title: 'Business goals before technology',
    copy: 'We listen to what your business actually needs first, rather than pushing unnecessary complexity.',
  },
  {
    code: '02',
    title: 'Mobile-first by default',
    copy: 'Most of your visitors arrive on a phone. We design for small screens, readable text, and easy tapping first.',
  },
  {
    code: '03',
    title: 'Plain-language communication',
    copy: 'No confusing technical jargon—you always know what is being built, why it matters, and what comes next.',
  },
  {
    code: '04',
    title: 'Transparent ownership & support',
    copy: 'Domains and hosting stay in your name, and launched websites include 6 months of basic post-launch support.',
  },
]

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([])
  const [services, setServices] = useState<ServiceItem[]>([])
  const [testimonials, setTestimonials] = useState<Testimonial[]>([])
  const [profile, setProfile] = useState<SiteProfile | null>(null)

  const [loading, setLoading] = useState(true)
  const [servicesLoading, setServicesLoading] = useState(true)

  const [error, setError] = useState('')
  const [servicesError, setServicesError] = useState('')

  useEffect(() => {
    let active = true

    Promise.allSettled([
      getFeaturedProjects(),
      getProjectsPaged({ page: 0, size: 3 }),
    ])
      .then(([featuredRes, pagedRes]) => {
        if (!active) return
        const featuredList =
          featuredRes.status === 'fulfilled'
            ? featuredRes.value.filter((project) => project.status === 'PUBLISHED')
            : []
        const latestList =
          pagedRes.status === 'fulfilled'
            ? pagedRes.value.content.filter((project) => project.status === 'PUBLISHED')
            : []
        if (featuredList.length > 0) {
          setProjects(featuredList)
        } else if (latestList.length > 0) {
          setProjects(latestList)
        } else if (featuredRes.status === 'rejected' && pagedRes.status === 'rejected') {
          setError('Projects are temporarily unavailable.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    getServices()
      .then((data) => {
        if (active) {
          setServices(
            data
              .filter((service) => service.published)
              .sort((a, b) => a.displayOrder - b.displayOrder),
          )
        }
      })
      .catch(() => {
        if (active) setServicesError('Services are temporarily unavailable.')
      })
      .finally(() => {
        if (active) setServicesLoading(false)
      })

    getTestimonials()
      .then((data) => {
        if (active) {
          setTestimonials(
            data
              .filter((t) => t.published && t.mediaType !== 'VIDEO' && Boolean(t.content))
              .sort((a, b) => a.displayOrder - b.displayOrder),
          )
        }
      })
      .catch(() => {})

    getProfile()
      .then((data) => {
        if (active) setProfile(data)
      })
      .catch(() => {
        if (active) setProfile(null)
      })

    const unsubFeatured = subscribeApiCache<Project[]>('/public/projects/featured', (data) => {
      const published = data.filter((project) => project.status === 'PUBLISHED')
      if (active && published.length > 0) setProjects(published)
    })
    const unsubPaged = subscribeApiCache<PageResponse<Project>>('/public/projects/paged?page=0&size=3', (data) => {
      if (active) {
        setProjects((prev) => (prev.length > 0 ? prev : data.content.filter((project) => project.status === 'PUBLISHED')))
      }
    })
    const unsubServices = subscribeApiCache<ServiceItem[]>('/public/services', (data) => {
      if (active) {
        setServices(
          data
            .filter((service) => service.published)
            .sort((a, b) => a.displayOrder - b.displayOrder),
        )
      }
    })
    const unsubTestimonials = subscribeApiCache<Testimonial[]>('/public/testimonials', (data) => {
      if (active) {
        setTestimonials(
          data
            .filter((t) => t.published && t.mediaType !== 'VIDEO' && Boolean(t.content))
            .sort((a, b) => a.displayOrder - b.displayOrder),
        )
      }
    })
    const unsubProfile = subscribeApiCache<SiteProfile>('/public/profile', (data) => {
      if (active) setProfile(data)
    })

    return () => {
      active = false
      unsubFeatured()
      unsubPaged()
      unsubServices()
      unsubTestimonials()
      unsubProfile()
    }
  }, [])

  const featured = projects.filter((project) => project.featured).slice(0, 3)
  const displayWork = featured.length > 0 ? featured : projects.slice(0, 3)
  const homeTestimonials = testimonials.slice(0, 3)

  return (
    <>
      {/* 1. Studio Hero */}
      <section className="agency-hero">
        <div className="hero-glow" />

        <div className="agency-hero-grid">
          <div className="hero-content">
            <div className="agency-hero-pill">
              <span className="status-dot" />
              {BRAND.name} · DIGITAL SOLUTIONS STUDIO
            </div>

            <TextReveal
              text="Your next big idea deserves a better digital experience."
              as="h1"
              immediate
              accentLastWords={3}
              staggerMs={42}
            />

            <Reveal delayMs={140} immediate>
              <p className="agency-hero-copy">
                {profile?.companyTagline ||
                  'We help businesses build meaningful digital experiences — from professional websites to online stores and custom digital solutions. Thoughtfully designed, built around your goals and made to grow with you.'}
              </p>
            </Reveal>

            <Reveal delayMs={210} immediate>
              <div className="agency-hero-actions">
                <Magnetic strength={0.16}>
                  <Link
                    className="button primary"
                    to="/request-quote"
                    onPointerEnter={() => prefetchRouteData('/request-quote')}
                    onFocus={() => prefetchRouteData('/request-quote')}
                  >
                    Let&apos;s talk about your project <ArrowUpRight size={16} />
                  </Link>
                </Magnetic>

                <Link
                  className="button secondary"
                  to="/our-work"
                  onPointerEnter={() => prefetchRouteData('/our-work')}
                  onFocus={() => prefetchRouteData('/our-work')}
                >
                  Explore our work <ArrowRight size={16} />
                </Link>
              </div>
            </Reveal>

            <p className="agency-hero-trust">
              Collaborative engineering · Transparent scoping · 100% client-owned domains &amp; hosting
            </p>
          </div>

          <Reveal variant="scale" delayMs={140} immediate>
            <HeroVisual />
          </Reveal>
        </div>
      </section>

      {/* 2. Customer Problem & Editorial Positioning */}
      <section className="trust-band" id="trust-positioning">
        <div className="trust-band-inner">
          <Reveal>
            <p className="eyebrow">WHY {BRAND.shortName.toUpperCase()}</p>
            <h2 className="trust-band-title">
              Good digital experiences should make business easier.
            </h2>
          </Reveal>

          <Reveal delayMs={90} className="trust-band-copy">
            <p>
              Whether you are launching your first company website, refreshing an outdated online presence, or untangling manual day-to-day workflows, technology should make running your business calmer and clearer.
            </p>
            <p>
              At {BRAND.name}, we listen to what your customers need first—before recommending any tool, package, or architecture.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Hairline Challenges -> Solutions Index */}
      <section className="section" aria-labelledby="problems-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">EVERYDAY BUSINESS CHALLENGES</p>
            <h2 id="problems-heading">
              Common hurdles holding businesses back <span>online.</span>
            </h2>
          </div>
          <p className="section-intro">
            You never need technical language to explain what feels broken. If one of these sounds familiar, we can help.
          </p>
        </div>

        <div className="problems-editorial-list">
          {PROBLEMS_SOLUTIONS.map((item, idx) => (
            <Reveal key={item.problem} delayMs={idx * 45} className="problems-editorial-row">
              <span className="problem-idx">{String(idx + 1).padStart(2, '0')}</span>
              <h3 className="problem-question">{item.problem}</h3>
              <p className="problem-answer">{item.solution}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 3.4 Services Overview (CMS-Driven) */}
      <section className="section services-section" id="services">
        <div className="section-heading">
          <div>
            <p className="eyebrow">WHAT WE DO</p>
            <h2>
              Services built for <span>real business needs.</span>
            </h2>
          </div>

          <p className="section-intro">
            Explore each service in plain language to see who it is for, what problem it solves, and what is included.
          </p>
        </div>

        {servicesLoading && (
          <div className="services-grid" aria-busy="true" aria-label="Loading services">
            {[1, 2, 3].map((i) => (
              <article className="service-card skeleton-card" key={i}>
                <div className="service-top">
                  <div className="skeleton-line skeleton-shimmer" style={{ width: '80px', height: '10px' }} />
                  <div className="skeleton-icon skeleton-shimmer" style={{ width: '22px', height: '22px' }} />
                </div>
                <div className="skeleton-line skeleton-title skeleton-shimmer" style={{ margin: '14px 0' }} />
                <div className="skeleton-line skeleton-shimmer" />
                <div className="skeleton-line skeleton-short skeleton-shimmer" />
              </article>
            ))}
          </div>
        )}

        {servicesError && <div className="empty-state error-state">{servicesError}</div>}

        {!servicesLoading && !servicesError && services.length === 0 && (
          <div className="empty-state">
            Our service offerings are being updated. Contact our team for custom requirements.
          </div>
        )}

        {!servicesLoading && !servicesError && services.length > 0 && (
          <div className="services-grid">
            {services.map((service, index) => {
              const Icon = getServiceIcon(service.icon)

              return (
                <Reveal key={service.id} delayMs={index * 55}>
                  <SpotlightCard className="service-card">
                    <div className="service-top">
                      <Icon size={24} />
                      <span>{String(index + 1).padStart(2, '0')}</span>
                    </div>

                    <h3>
                      <Link to={`/services/${service.slug || service.id}`}>
                        {service.title}
                      </Link>
                    </h3>

                    <p>{service.shortDescription || service.description}</p>

                    {service.targetAudience && (
                      <p className="service-audience-note" style={{ fontSize: '13.5px', color: 'var(--text-muted)', marginTop: '10px' }}>
                        <strong>Ideal for:</strong> {service.targetAudience}
                      </p>
                    )}

                    <div className="service-card-meta" style={{ marginTop: 'auto', paddingTop: '18px' }}>
                      <Link
                        className="text-link"
                        to={`/services/${service.slug || service.id}`}
                      >
                        Explore This Service <ArrowUpRight size={14} />
                      </Link>
                    </div>
                  </SpotlightCard>
                </Reveal>
              )
            })}
          </div>
        )}

        <Link className="text-link" to="/services">
          Compare all services <ArrowUpRight size={15} />
        </Link>
      </section>

      {/* Guided Project Starter (Customer Engagement) */}
      <GuidedProjectStarter />

      {/* 3.5 How We Work (CMS ProcessSection) */}
      <ProcessSection />

      {/* 3.6 Selected Work (Compact Editorial Cards) */}
      <section className="section work-section" id="work">
        <div className="section-heading">
          <div>
            <p className="eyebrow">SELECTED WORK</p>
            <h2>
              Projects built for <span>clarity &amp; usability.</span>
            </h2>
          </div>

          <Link className="text-link" to="/our-work">
            View full portfolio <ArrowUpRight size={15} />
          </Link>
        </div>

        {loading && (
          <div className="editorial-work-grid" aria-busy="true" aria-label="Loading featured projects">
            {[1, 2, 3].map((i) => (
              <article className="editorial-work-card skeleton-project-card" key={i}>
                <div className="editorial-work-media skeleton-shimmer" />
                <div className="editorial-work-body">
                  <div className="skeleton-line skeleton-title skeleton-shimmer" style={{ height: '22px' }} />
                  <div className="skeleton-line skeleton-shimmer" />
                </div>
              </article>
            ))}
          </div>
        )}

        {error && <div className="empty-state error-state">{error}</div>}

        {!loading && !error && displayWork.length === 0 && (
          <div className="empty-state">
            Selected team case studies will appear here shortly.
          </div>
        )}

        {!loading && !error && displayWork.length > 0 && (
          <div className="editorial-work-grid">
            {displayWork.map((project, index) => (
              <Reveal key={project.id} delayMs={index * 65}>
                <SpotlightCard className="editorial-work-card">
                  <Link
                    className="editorial-work-media"
                    to={`/projects/${project.slug}`}
                    onPointerEnter={() => prefetchProject(project.slug)}
                    onFocus={() => prefetchProject(project.slug)}
                  >
                    {project.thumbnailUrl ? (
                      <img
                        src={assetUrl(project.thumbnailUrl, 760)}
                        alt={project.title}
                        loading="lazy"
                      />
                    ) : (
                      <div className="image-placeholder">
                        <Layers3 size={34} />
                        <span>PROJECT PREVIEW</span>
                      </div>
                    )}
                  </Link>

                  <div className="editorial-work-body">
                    <div className="editorial-work-meta">
                      <span>{project.category || 'CASE STUDY'}</span>
                      {project.clientName && <span>{project.clientName}</span>}
                    </div>

                    <h3>
                      <Link to={`/projects/${project.slug}`}>{project.title}</Link>
                    </h3>

                    <p>{project.shortDescription}</p>

                    {project.problemStatement?.trim() && (
                      <div className="editorial-work-context">
                        <strong>Focus:</strong> {project.problemStatement.trim()}
                      </div>
                    )}

                    <div className="editorial-work-footer">
                      <Link className="text-link" to={`/projects/${project.slug}`}>
                        View Case Study <ArrowUpRight size={15} />
                      </Link>
                    </div>
                  </div>
                </SpotlightCard>
              </Reveal>
            ))}
          </div>
        )}

        {homeTestimonials.length > 0 && (
          <div style={{ marginTop: '64px' }}>
            <div className="section-subhead">
              <p className="eyebrow">CLIENT FEEDBACK</p>
              <h2>
                Words from businesses <span>we&apos;ve worked with.</span>
              </h2>
            </div>

            <div className="reviews-grid">
              {homeTestimonials.map((review) => (
                <article className="review-card" key={review.id}>
                  <div className="review-quote-head">
                    <Quote size={20} />
                    {review.projectTitle && (
                      <span className="video-project-tag">{review.projectTitle}</span>
                    )}
                  </div>
                  <p className="review-body">"{review.content}"</p>
                  <div className="review-author">
                    {review.avatarUrl ? (
                      <img src={assetUrl(review.avatarUrl, 160)} alt={review.name} loading="lazy" />
                    ) : (
                      <div className="team-avatar-fallback" style={{ width: '40px', height: '40px', fontSize: '14px' }}>
                        {review.name.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <strong>{review.name}</strong>
                      <span>{[review.role, review.company].filter(Boolean).join(' · ') || 'Client'}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 3.7 Why Work With WEBORA */}
      <section className="section" aria-labelledby="why-webora-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">WHY WORK WITH {BRAND.shortName.toUpperCase()}</p>
            <h2 id="why-webora-heading">
              A collaborative team you can <span>actually talk to.</span>
            </h2>
          </div>
          <Link className="text-link" to="/about">
            Learn about our team <ArrowUpRight size={15} />
          </Link>
        </div>

        <div className="why-architectural-grid">
          {WHY_WEBORA.map((item, idx) => (
            <Reveal key={item.code} delayMs={idx * 55} className="why-architectural-cell">
              <span>{item.code}</span>
              <h3>{item.title}</h3>
              <p>{item.copy}</p>
            </Reveal>
          ))}
        </div>

        <div className="home-pricing-strip" style={{ marginTop: '40px' }}>
          <div>
            <h3>Transparent INR Pricing &amp; 6 Months Basic Support</h3>
            <p>
              Static websites start from ₹4,000, business CMS sites from ₹5,000, with 100% client-owned domains and hosting.
            </p>
          </div>
          <div className="home-pricing-actions">
            <Link className="button primary" to="/pricing">
              View Pricing &amp; Policy <ArrowUpRight size={15} />
            </Link>
            <Link className="button secondary" to="/request-quote">
              Request a Quote
            </Link>
          </div>
        </div>
      </section>

      {/* 3.8 FAQ Preview (CMS-Driven) */}
      <div className="section">
        <FaqSection limit={4} showAllLink />
      </div>

      {/* 3.9 Strong Closing CTA */}
      <CtaBand />
    </>
  )
}
