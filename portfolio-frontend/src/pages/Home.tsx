import HeroVisual from '../components/HeroVisual'
import ProcessSection from '../components/ProcessSection'
import FaqSection from '../components/FaqSection'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Code2,
  Layers3,
  MonitorSmartphone,
  Workflow,
  Database,
  Palette,
  ShieldCheck,
  Cloud,
  Smartphone,
  Globe,
  Settings,
  Wrench,
  Briefcase,
  Clock,
  Quote,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  getProjects,
  getProfile,
  getServices,
  getTestimonials,
  assetUrl,
  prefetchProject,
  prefetchRouteData,
  subscribeApiCache,
} from '../api'
import { BRAND } from '../config/brand'
import { Magnetic, Reveal, SpotlightCard, TextReveal } from '../motion'
import type { Project } from '../types'
import type { SiteProfile, ServiceItem, Testimonial } from '../api'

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

    getProjects()
      .then((data) => {
        if (active) {
          setProjects(data.filter((project) => project.status === 'PUBLISHED'))
        }
      })
      .catch(() => {
        if (active) setError('Projects are temporarily unavailable.')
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

    const unsubProjects = subscribeApiCache<Project[]>('/public/projects', (data) => {
      if (active) setProjects(data.filter((project) => project.status === 'PUBLISHED'))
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
      unsubProjects()
      unsubServices()
      unsubTestimonials()
      unsubProfile()
    }
  }, [])

  const featured = projects.filter((project) => project.featured).slice(0, 3)
  const homeTestimonials = testimonials.slice(0, 3)

  return (
    <>
      <section className="hero">
        <div className="hero-glow" />

        <div className="hero-grid">
          <div className="hero-content">
            <div className="hero-label">
              <span className="status-dot" />
              {BRAND.tagline.toUpperCase()}
            </div>

            <TextReveal
              text="We build what moves your business forward."
              as="h1"
              immediate
              accentLastWords={3}
              staggerMs={46}
            />

            <Reveal delayMs={180} immediate>
              <p className="hero-copy">
                {profile?.companyTagline ||
                  `${BRAND.name} is a collaborative digital solutions team building reliable websites, e-commerce platforms, and custom web applications.`}
              </p>
            </Reveal>

            <Reveal delayMs={260} immediate>
              <div className="hero-actions">
                <Magnetic strength={0.18}>
                  <Link
                    className="button primary"
                    to="/request-quote"
                    onPointerEnter={() => prefetchRouteData('/request-quote')}
                    onFocus={() => prefetchRouteData('/request-quote')}
                  >
                    Request a Quote <ArrowUpRight size={16} />
                  </Link>
                </Magnetic>

                <Link
                  className="button secondary"
                  to="/our-work"
                  onPointerEnter={() => prefetchRouteData('/our-work')}
                  onFocus={() => prefetchRouteData('/our-work')}
                >
                  Explore Our Work <ArrowRight size={16} />
                </Link>
              </div>
            </Reveal>
          </div>
          <Reveal variant="scale" delayMs={150} immediate>
            <HeroVisual />
          </Reveal>
        </div>

        <div className="hero-bottom">
          <span>COLLABORATIVE ENGINEERING. PRACTICAL RESULTS.</span>
          <a href="#services">
            SCROLL TO EXPLORE <ArrowDown size={13} />
          </a>
        </div>
      </section>

      <section className="section services-section" id="services">
        <div className="section-heading">
          <div>
            <p className="eyebrow">OUR SERVICES</p>
            <h2>
              Solutions built
              <br />
              <span>around your needs.</span>
            </h2>
          </div>

          <p className="section-intro">
            From planning and UI/UX design to full-stack development and ongoing maintenance, our team delivers practical software.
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

                    {(service.startingPriceLabel || service.deliveryTimeline) && (
                      <div className="service-card-meta" style={{ marginTop: 'auto', paddingTop: '18px' }}>
                        {service.startingPriceLabel && (
                          <span className="service-pill">{service.startingPriceLabel}</span>
                        )}
                        {service.deliveryTimeline && (
                          <span className="service-pill muted-pill">
                            <Clock size={12} /> {service.deliveryTimeline}
                          </span>
                        )}
                      </div>
                    )}
                  </SpotlightCard>
                </Reveal>
              )
            })}
          </div>
        )}

        <Link className="text-link" to="/services">
          Explore our services <ArrowUpRight size={15} />
        </Link>
      </section>

      <section className="section work-section" id="work">
        <div className="section-heading">
          <div>
            <p className="eyebrow">OUR WORK</p>
            <h2>
              Work that speaks
              <br />
              <span>for itself.</span>
            </h2>
          </div>

          <Link className="text-link" to="/our-work">
            View all work &amp; reviews <ArrowUpRight size={15} />
          </Link>
        </div>

        {loading && (
          <div className="project-grid" aria-busy="true" aria-label="Loading featured projects">
            {[1, 2, 3].map((i) => (
              <article className="project-card skeleton-project-card" key={i}>
                <div className="project-image skeleton-shimmer" />
                <div className="project-meta">
                  <div className="skeleton-line skeleton-shimmer" style={{ width: '60px', height: '10px' }} />
                  <div className="skeleton-line skeleton-shimmer" style={{ width: '80px', height: '10px' }} />
                </div>
                <div className="skeleton-line skeleton-title skeleton-shimmer" style={{ height: '24px' }} />
                <div className="skeleton-line skeleton-shimmer" />
              </article>
            ))}
          </div>
        )}

        {error && <div className="empty-state error-state">{error}</div>}

        {!loading && !error && featured.length === 0 && (
          <div className="empty-state">
            Selected team case studies will appear here shortly.
          </div>
        )}

        {!loading && !error && featured.length > 0 && (
          <div className="project-grid">
            {featured.map((project, index) => (
              <Reveal key={project.id} delayMs={index * 70}>
                <SpotlightCard className="project-card">
                  <Link
                    className="project-image project-thumb"
                    to={`/projects/${project.slug}`}
                    onPointerEnter={() => prefetchProject(project.slug)}
                    onFocus={() => prefetchProject(project.slug)}
                  >
                    {project.thumbnailUrl ? (
                      <img
                        src={assetUrl(project.thumbnailUrl, 800)}
                        alt={project.title}
                        loading="lazy"
                      />
                    ) : (
                      <div className="image-placeholder">
                        <Layers3 size={38} />
                        <span>PROJECT PREVIEW</span>
                      </div>
                    )}

                    <span className="image-arrow">
                      <ArrowUpRight size={19} />
                    </span>
                  </Link>

                  <div className="project-meta">
                    <span>{project.category || 'PROJECT'}</span>
                    <span>{project.technologies?.length || 0} TECHNOLOGIES</span>
                  </div>

                  <h3>
                    <Link to={`/projects/${project.slug}`}>{project.title}</Link>
                  </h3>

                  <p>{project.shortDescription}</p>

                  <div className="tags">
                    {project.technologies?.slice(0, 5).map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>
                </SpotlightCard>
              </Reveal>
            ))}
          </div>
        )}

        {homeTestimonials.length > 0 && (
          <div style={{ marginTop: '64px' }}>
            <div className="section-subhead">
              <p className="eyebrow">CLIENT TESTIMONIALS</p>
              <h2>
                Trusted by teams <span>we partner with.</span>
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

        <div className="home-pricing-strip">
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

      <section className="about-section" id="about">
        <div className="about-inner">
          <div>
            <p className="eyebrow">ABOUT OUR TEAM</p>

            <h2>
              {BRAND.name}
              <br />
              <span>{profile?.headline || BRAND.tagline}</span>
            </h2>
          </div>

          <div className="about-content">
            <p>
              {profile?.bio ||
                'We are a collaborative freelancing team focused on clarity, usability, and long-term maintainability.'}
            </p>

            <p>
              {(profile?.location || BRAND.location) && `Based in ${profile?.location || BRAND.location}. `}
              Our team works together across discovery, design, development, testing, and ongoing support—choosing the right technology for each client problem.
            </p>

            <Link className="text-link" to="/about">
              Meet our team <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      <ProcessSection />

      <div className="section">
        <FaqSection limit={4} showAllLink />
      </div>

      <section className="contact-section" id="contact">
        <div className="contact-orb" />

        <Reveal>
          <p className="eyebrow">HAVE A PROJECT IN MIND?</p>
        </Reveal>

        <TextReveal
          text="Let's build something together."
          as="h2"
          accentLastWords={1}
        />

        <Reveal delayMs={120}>
          <p>
            Tell our team what you are looking to build, improve, or maintain. Start with a tailored quote request or a quick conversation.
          </p>
        </Reveal>

        <Reveal delayMs={200}>
          <div className="hero-actions">
            <Magnetic strength={0.18}>
              <Link className="button primary" to="/request-quote">
                Request a Quote <ArrowUpRight size={16} />
              </Link>
            </Magnetic>
            <Link className="button secondary" to="/contact">
              Contact Our Team <ArrowRight size={16} />
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  )
}
