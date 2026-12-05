import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Cloud,
  Code2,
  Compass,
  Database,
  Disc3,
  Globe,
  Layers3,
  MonitorSmartphone,
  MousePointerClick,
  Palette,
  Quote,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Workflow,
  Wrench,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import HeroVisual from '../components/HeroVisual'
import CardStackDeck from '../components/CardStackDeck'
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
import { useViewportOrientation } from '../hooks/useViewportOrientation'
import { Magnetic, Reveal, SpotlightCard, Tilt3D, useReducedMotion } from '../motion'
import type { Project } from '../types'

const HERO_PHRASES = ['stand out.', 'scale fast.', 'convert leads.', 'build trust.']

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

interface ChallengeItem {
  id: string
  shortLabel: string
  problem: string
  solution: string
  impact: string
  icon: LucideIcon
}

const CHALLENGES: ChallengeItem[] = [
  {
    id: 'visibility',
    shortLabel: 'Invisible Online',
    problem: 'Customers cannot find your business quickly',
    solution:
      'Search-ready, lightning-fast sites where buyers grasp your value in 5 seconds.',
    impact: 'Instant First Impression',
    icon: Search,
  },
  {
    id: 'mobile',
    shortLabel: 'Dated Mobile UX',
    problem: 'Your site feels cramped or broken on phones',
    solution:
      'Orientation-aware, thumb-friendly interfaces with crisp 3D depth on any screen.',
    impact: 'Portrait & Landscape Ready',
    icon: Smartphone,
  },
  {
    id: 'conversion',
    shortLabel: 'Low Inquiries',
    problem: 'Visitors browse but leave without contacting you',
    solution:
      'Guided quote flows, clear service tiers, and frictionless CTAs that convert.',
    impact: 'Higher Lead Capture',
    icon: MousePointerClick,
  },
  {
    id: 'manual',
    shortLabel: 'Manual Chaos',
    problem: 'Daily operations rely on scattered chats & sheets',
    solution:
      'Custom portals, CMS dashboards, and automated inquiry pipelines in one place.',
    impact: 'Hours Saved Weekly',
    icon: Workflow,
  },
  {
    id: 'clarity',
    shortLabel: 'Hard to Pitch',
    problem: 'Products & services are tough to explain over chat',
    solution:
      'Interactive catalogs, visual case studies, and clear breakdowns that sell 24/7.',
    impact: '24/7 Digital Salesperson',
    icon: Layers3,
  },
]

const WHY_VELANTURE = [
  {
    code: '01',
    title: 'Outcome-First Engineering',
    copy: 'Every feature ties directly to leads, speed, or simpler ops.',
    icon: Zap,
  },
  {
    code: '02',
    title: 'Adaptive on Every Screen',
    copy: 'Zero overlap across portrait phones, landscape tablets, and desktops.',
    icon: MonitorSmartphone,
  },
  {
    code: '03',
    title: 'Zero Jargon, Full Clarity',
    copy: 'Clear milestones, live previews, and direct communication.',
    icon: Sparkles,
  },
  {
    code: '04',
    title: '100% Yours + 45-Day Care',
    copy: 'Domains & hosting stay in your name + 45 days post-deploy support.',
    icon: ShieldCheck,
  },
]

type HubTabId = 'services' | 'solve' | 'process' | 'starter'

const HUB_TABS: Array<{ id: HubTabId; label: string; icon: LucideIcon }> = [
  { id: 'services', label: 'Capabilities', icon: Disc3 },
  { id: 'solve', label: 'Solve Hurdles', icon: Zap },
  { id: 'process', label: '6-Step Process', icon: Compass },
  { id: 'starter', label: 'Match & Pricing', icon: Sparkles },
]

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([])
  const [services, setServices] = useState<ServiceItem[]>([])
  const [testimonials, setTestimonials] = useState<Testimonial[]>([])
  const [profile, setProfile] = useState<SiteProfile | null>(null)
  const [activeChallengeId, setActiveChallengeId] = useState<string>(CHALLENGES[0].id)
  const [hubTab, setHubTab] = useState<HubTabId>('services')
  const [heroPhraseIdx, setHeroPhraseIdx] = useState(0)
  const reduced = useReducedMotion()
  const hubTabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const solveTabRefs = useRef<Array<HTMLButtonElement | null>>([])

  useEffect(() => {
    if (reduced) return
    let intervalId: number | undefined
    const startDelayId = window.setTimeout(() => {
      setHeroPhraseIdx((prev) => (prev + 1) % HERO_PHRASES.length)
      intervalId = window.setInterval(() => {
        setHeroPhraseIdx((prev) => (prev + 1) % HERO_PHRASES.length)
      }, 2800)
    }, 4500)
    return () => {
      window.clearTimeout(startDelayId)
      if (intervalId !== undefined) window.clearInterval(intervalId)
    }
  }, [reduced])

  const [loading, setLoading] = useState(true)
  const [servicesLoading, setServicesLoading] = useState(true)

  const [error, setError] = useState('')
  const [servicesError, setServicesError] = useState('')

  useEffect(() => {
    let active = true

    Promise.allSettled([
      getFeaturedProjects(),
      getProjectsPaged({ page: 0, size: 24 }),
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
        if (latestList.length > 0) {
          // Put featured projects first, followed by all other published projects
          const featuredIds = new Set(featuredList.map((p) => p.id))
          const merged = [
            ...featuredList,
            ...latestList.filter((p) => !featuredIds.has(p.id)),
          ]
          setProjects(merged)
        } else if (featuredList.length > 0) {
          setProjects(featuredList)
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
    const unsubPaged = subscribeApiCache<PageResponse<Project>>('/public/projects/paged?page=0&size=24', (data) => {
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

  const { width } = useViewportOrientation()
  const useStackedDeck = width < 900

  const displayServices = useStackedDeck ? services : services.slice(0, 6)
  const displayWork = useStackedDeck ? projects : projects.slice(0, 6)
  const homeTestimonials = testimonials.slice(0, 3)

  const renderServiceCard = (service: ServiceItem, index: number) => {
    const Icon = getServiceIcon(service.icon)
    const accentClass = `service-tone-${(index % 3) + 1}`

    return (
      <SpotlightCard
        key={service.id}
        className={`service-card service-card-adv ${accentClass}`}
        maxTilt={6.5}
      >
        <div className="service-adv-glow" aria-hidden="true" />
        <div className="service-top">
          <div className="service-cd-orb" aria-hidden="true">
            <span className="service-cd-ring" />
            <span className="service-cd-core">
              <Icon size={20} />
            </span>
          </div>
          <span className="service-index-chip">
            {String(index + 1).padStart(2, '0')}
          </span>
        </div>

        <h3>
          <Link to={`/services/${service.slug || service.id}`}>
            {service.title}
          </Link>
        </h3>

        <p className="service-adv-desc">
          {service.shortDescription || service.description}
        </p>

        <div className="service-card-meta">
          <Link
            className="text-link"
            to={`/services/${service.slug || service.id}`}
          >
            Explore Service <ArrowUpRight size={15} />
          </Link>
        </div>
      </SpotlightCard>
    )
  }

  const renderWorkCard = (project: Project) => (
    <SpotlightCard key={project.id} className="editorial-work-card">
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
            decoding="async"
          />
        ) : (
          <div className="image-placeholder">
            <Layers3 size={34} />
            <span>PROJECT PREVIEW</span>
          </div>
        )}
        <span className="work-media-pill">{project.category || 'CASE STUDY'}</span>
        <span className="work-media-orb" aria-hidden="true">
          <ArrowUpRight size={15} />
        </span>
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

        {project.outcomeMetrics && (
          <p className="editorial-work-outcome">{project.outcomeMetrics}</p>
        )}

        <div className="editorial-work-footer">
          <Link className="text-link" to={`/projects/${project.slug}`}>
            View Case Study <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    </SpotlightCard>
  )

  const renderReviewCard = (review: Testimonial) => (
    <SpotlightCard className="review-card" key={review.id}>
      <div className="review-quote-head">
        <Quote size={18} />
        {review.projectTitle && (
          <span className="video-project-tag">{review.projectTitle}</span>
        )}
      </div>
      <p className="review-body">&ldquo;{review.content}&rdquo;</p>
      <div className="review-author">
        {review.avatarUrl ? (
          <img src={assetUrl(review.avatarUrl, 160)} alt={review.name} loading="lazy" decoding="async" width={40} height={40} />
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
    </SpotlightCard>
  )
  const activeChallenge =
    CHALLENGES.find((item) => item.id === activeChallengeId) || CHALLENGES[0]
  const ActiveChallengeIcon = activeChallenge.icon

  return (
    <>
      {/* 1. Interactive 3D Studio Hero + Animated Character */}
      <section className="agency-hero">
        <div className="hero-3d-backdrop" aria-hidden="true">
          <div className="hero-arch-grid-bg" />
          <div className="hero-arch-orb" />
        </div>
        <div className="hero-glow" />

        <div className="agency-hero-grid">
          <div className="hero-content">
            <div className="agency-hero-pill hero-pill-live">
              <span className="status-dot" />
              <span>{BRAND.name} · ACCEPTING NEW PROJECTS</span>
            </div>

            <h1 className="hero-kinetic-title">
              Websites &amp; custom apps{' '}
              <span className="hero-title-muted">engineered to</span>{' '}
              <span className="hero-word-stage">
                <span key={heroPhraseIdx} className="hero-rotating-word">
                  {HERO_PHRASES[heroPhraseIdx]}
                </span>
              </span>
            </h1>

            <p className="agency-hero-copy hero-animated-tagline hero-callout-copy">
              {profile?.companyTagline ||
                'High-speed websites, online stores, and custom web apps—crafted with 3D polish, clear pricing, and zero technical clutter.'}
            </p>

            <div className="agency-hero-actions hero-actions-enter">
              <Magnetic strength={0.16}>
                <Link
                  className="button primary hero-primary-btn"
                  to="/request-quote"
                  onPointerEnter={() => prefetchRouteData('/request-quote')}
                  onFocus={() => prefetchRouteData('/request-quote')}
                >
                  Start a Project <ArrowUpRight size={16} />
                </Link>
              </Magnetic>

              <Link
                className="button secondary"
                to="/our-work"
                onPointerEnter={() => prefetchRouteData('/our-work')}
                onFocus={() => prefetchRouteData('/our-work')}
              >
                Explore Work <ArrowRight size={16} />
              </Link>

              <Link
                className="text-link"
                to="/pricing"
                onPointerEnter={() => prefetchRouteData('/pricing')}
                onFocus={() => prefetchRouteData('/pricing')}
              >
                See Pricing <ArrowUpRight size={15} />
              </Link>
            </div>

            <div className="hero-proof-strip" aria-label="Studio highlights">
              <div className="hero-proof-item">
                <strong>₹4,000+</strong>
                <span>Starting builds</span>
              </div>
              <div className="hero-proof-item">
                <strong>45 Days</strong>
                <span>Post-deploy care</span>
              </div>
              <div className="hero-proof-item">
                <strong>100%</strong>
                <span>Client-owned</span>
              </div>
            </div>
          </div>

          <Reveal variant="scale" delayMs={120} immediate>
            <HeroVisual />
          </Reveal>
        </div>
      </section>

      {/* 2. Unified Interactive Studio Hub (Replaces 6 stacked sections -> ultra-short mobile scroll) */}
      <section className="section studio-hub-section" id="services" aria-label="Interactive studio explorer">
        <div className="studio-hub-bar" role="tablist" aria-label="Explore studio capabilities">
          {HUB_TABS.map((tab, idx) => {
            const Icon = tab.icon
            const active = hubTab === tab.id
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  hubTabRefs.current[idx] = el
                }}
                id={`hub-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`hub-panel-${tab.id}`}
                tabIndex={active ? 0 : -1}
                className={`studio-hub-tab ${active ? 'is-active' : ''}`}
                onClick={() => setHubTab(tab.id)}
                onKeyDown={(e) => {
                  let next = -1
                  if (e.key === 'ArrowRight') next = (idx + 1) % HUB_TABS.length
                  else if (e.key === 'ArrowLeft') next = (idx - 1 + HUB_TABS.length) % HUB_TABS.length
                  else if (e.key === 'Home') next = 0
                  else if (e.key === 'End') next = HUB_TABS.length - 1
                  if (next >= 0) {
                    e.preventDefault()
                    setHubTab(HUB_TABS[next].id)
                    hubTabRefs.current[next]?.focus()
                  }
                }}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Tab 1: Capabilities (CD-Disc 3D Service Cards) */}
        {hubTab === 'services' && (
          <div id="hub-panel-services" className="studio-hub-panel" role="tabpanel" aria-labelledby="hub-tab-services">
            <div className="section-heading">
              <div>
                <p className="eyebrow">
                  <Disc3 size={13} className="spin-slow-icon" aria-hidden="true" /> CAPABILITIES
                </p>
                <h2>
                  Services built for <span>speed &amp; scale.</span>
                </h2>
              </div>
              <Link className="text-link" to="/services">
                Compare all services <ArrowUpRight size={15} />
              </Link>
            </div>

            {servicesLoading && (
              <div className="services-grid" aria-busy="true" aria-label="Loading services">
                {[1, 2, 3].map((i) => (
                  <article className="service-card service-card-adv skeleton-card" key={i}>
                    <div className="service-top">
                      <div className="skeleton-icon skeleton-shimmer" style={{ width: '48px', height: '48px', borderRadius: '999px' }} />
                      <div className="skeleton-line skeleton-shimmer" style={{ width: '36px', height: '12px' }} />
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
              useStackedDeck ? (
                <CardStackDeck
                  items={services}
                  getKey={(s) => s.id}
                  renderCard={renderServiceCard}
                  ariaLabel="Services showcase"
                />
              ) : (
                <div className="services-grid">
                  {displayServices.map((service, index) => renderServiceCard(service, index))}
                </div>
              )
            )}
          </div>
        )}

        {/* Tab 2: Interactive Challenges -> Solutions Deck */}
        {hubTab === 'solve' && (
          <div id="hub-panel-solve" className="studio-hub-panel" role="tabpanel" aria-labelledby="hub-tab-solve">
            <div className="section-heading">
              <div>
                <p className="eyebrow">
                  <Zap size={13} aria-hidden="true" /> SOLVE REAL BOTTLENECKS
                </p>
                <h2 id="problems-heading">
                  Pick what&apos;s slowing you down <span>right now.</span>
                </h2>
              </div>
            </div>

            <div className="solve-deck-grid">
              <div className="solve-pill-list" role="tablist" aria-label="Business challenges">
                {CHALLENGES.map((item, idx) => {
                  const Icon = item.icon
                  const selected = item.id === activeChallenge.id
                  return (
                    <button
                      key={item.id}
                      ref={(el) => {
                        solveTabRefs.current[idx] = el
                      }}
                      id={`solve-tab-${item.id}`}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-controls={`solve-panel-${item.id}`}
                      tabIndex={selected ? 0 : -1}
                      className={`solve-pill-btn ${selected ? 'is-active' : ''}`}
                      onClick={() => setActiveChallengeId(item.id)}
                      onKeyDown={(e) => {
                        let next = -1
                        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (idx + 1) % CHALLENGES.length
                        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (idx - 1 + CHALLENGES.length) % CHALLENGES.length
                        else if (e.key === 'Home') next = 0
                        else if (e.key === 'End') next = CHALLENGES.length - 1
                        if (next >= 0) {
                          e.preventDefault()
                          setActiveChallengeId(CHALLENGES[next].id)
                          solveTabRefs.current[next]?.focus()
                        }
                      }}
                    >
                      <span className="solve-pill-idx">{String(idx + 1).padStart(2, '0')}</span>
                      <Icon size={15} aria-hidden="true" />
                      <span>{item.shortLabel}</span>
                    </button>
                  )
                })}
              </div>

              <Tilt3D maxTilt={5} perspective={1000} scale={1.01}>
                <SpotlightCard className="solve-solution-card" key={activeChallenge.id}>
                  <div
                    id={`solve-panel-${activeChallenge.id}`}
                    role="tabpanel"
                    aria-labelledby={`solve-tab-${activeChallenge.id}`}
                    style={{ display: 'contents' }}
                  >
                  <div className="solve-card-top">
                    <span className="solve-card-icon" aria-hidden="true">
                      <ActiveChallengeIcon size={20} />
                    </span>
                    <span className="solve-impact-badge">{activeChallenge.impact}</span>
                  </div>
                  <h3>{activeChallenge.problem}</h3>
                  <p>{activeChallenge.solution}</p>
                  <div className="solve-card-footer">
                    <Link className="text-link" to="/request-quote">
                      Solve this for my business <ArrowUpRight size={15} />
                    </Link>
                  </div>
                  </div>
                </SpotlightCard>
              </Tilt3D>
            </div>
          </div>
        )}

        {/* Tab 3: 6-Stage Delivery Stepper */}
        {hubTab === 'process' && (
          <div id="hub-panel-process" className="studio-hub-panel" role="tabpanel" aria-labelledby="hub-tab-process">
            <ProcessSection />
          </div>
        )}

        {/* Tab 4: Guided Starter + Edge & Pricing */}
        {hubTab === 'starter' && (
          <div id="hub-panel-starter" className="studio-hub-panel" role="tabpanel" aria-labelledby="hub-tab-starter">
            <GuidedProjectStarter />

            <div className="why-architectural-grid" style={{ marginTop: '24px' }}>
              {WHY_VELANTURE.map((item) => {
                const Icon = item.icon
                return (
                  <SpotlightCard key={item.code} className="why-architectural-cell why-bento-card">
                    <div className="why-cell-head">
                      <span>{item.code}</span>
                      <Icon size={17} aria-hidden="true" />
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.copy}</p>
                  </SpotlightCard>
                )
              })}
            </div>

            <div className="home-pricing-strip" style={{ marginTop: '20px' }}>
              <div>
                <h3>Static sites from ₹4,000 · Dynamic CMS from ₹5,000</h3>
                <p>100% client-owned domains &amp; hosting + 45 days post-deploy support included.</p>
              </div>
              <div className="home-pricing-actions">
                <Link className="button primary" to="/pricing">
                  Pricing &amp; Plans <ArrowUpRight size={15} />
                </Link>
                <Link className="button secondary" to="/request-quote">
                  Get Quote
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 3. Selected Work & Client Feedback */}
      <section className="section work-section" id="work">
        <div className="section-heading">
          <div>
            <p className="eyebrow">
              <Sparkles size={13} aria-hidden="true" /> SELECTED WORK
            </p>
            <h2>
              Crafted for <span>real-world impact.</span>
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
          useStackedDeck ? (
            <CardStackDeck
              items={displayWork}
              getKey={(p) => p.id}
              renderCard={(project) => renderWorkCard(project)}
              ariaLabel="Selected work showcase"
            />
          ) : (
            <div className="editorial-work-grid">
              {displayWork.map((project, index) => (
                <Reveal key={project.id} delayMs={index * 60}>
                  {renderWorkCard(project)}
                </Reveal>
              ))}
            </div>
          )
        )}

        {homeTestimonials.length > 0 && (
          <div className="home-testimonials-block">
            <div className="section-heading">
              <div>
                <p className="eyebrow">CLIENT FEEDBACK</p>
                <h2>
                  Trusted by teams <span>shipping fast.</span>
                </h2>
              </div>

              <div className="home-reviews-actions">
                <Link className="text-link" to="/reviews#write-review">
                  Leave a Review <ArrowUpRight size={15} />
                </Link>
                <Link className="button secondary small-btn" to="/reviews">
                  View All Reviews{testimonials.length > 3 ? ` (${testimonials.length})` : ''} <ArrowUpRight size={15} />
                </Link>
              </div>
            </div>

            {useStackedDeck ? (
              <CardStackDeck
                items={homeTestimonials}
                getKey={(r) => r.id}
                renderCard={(review) => renderReviewCard(review)}
                ariaLabel="Client feedback"
              />
            ) : (
              <div className="reviews-grid">
                {homeTestimonials.map((review) => renderReviewCard(review))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 4. Compact FAQ + Closing CTA */}
      <div className="section">
        <FaqSection limit={3} showAllLink />
      </div>

      <CtaBand />
    </>
  )
}
