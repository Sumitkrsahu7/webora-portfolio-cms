import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ExternalLink, Layers3, Mail, MessageCircle, Play, Quote } from 'lucide-react'
import { getPublishedProjectsPaged, getPublishedServices, getPublishedTestimonials } from '../content'
import type { Project, Testimonial } from '../content/types'
import { WhatsAppContactButton, EmailContactButton } from '../components/ContactActions'
import { BRAND } from '../config/brand'
import { Reveal, SpotlightCard, TextReveal } from '../motion'
import { assetUrl, parseVideoEmbed } from '../utils'
import { buildEmailUrl, buildWhatsAppUrl } from '../utils/contact'

type WorkFilter = 'ALL' | 'PROJECTS' | 'WRITTEN' | 'VIDEO'

function VideoTestimonialCard({ item }: { item: Testimonial }) {
  const [playing, setPlaying] = useState(false)
  const parsed = parseVideoEmbed(item.videoUrl)
  const customPoster = item.thumbnailUrl ? assetUrl(item.thumbnailUrl, 800) : undefined
  const poster =
    customPoster || (parsed?.kind === 'iframe' ? parsed.posterUrl : undefined)

  return (
    <article className="video-story-card">
      <div className="video-frame-shell">
        {playing && parsed?.kind === 'iframe' ? (
          <iframe
            src={parsed.embedUrl}
            title={`${item.name} video testimonial`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            sandbox="allow-scripts allow-same-origin allow-presentation"
            loading="lazy"
          />
        ) : playing && parsed?.kind === 'video' ? (
          <video src={parsed.streamUrl} poster={poster} controls autoPlay playsInline />
        ) : (
          <button
            type="button"
            className="video-poster-trigger"
            onClick={() => {
              if (parsed?.kind === 'external') {
                window.open(parsed.href, '_blank', 'noopener,noreferrer')
              } else if (parsed) {
                setPlaying(true)
              }
            }}
            aria-label={`Play video testimonial from ${item.name}`}
          >
            {poster ? (
              <img src={poster} alt={item.name} loading="lazy" />
            ) : (
              <div className="video-poster-placeholder">
                <Play size={34} />
              </div>
            )}
            <span className="video-play-badge">
              {parsed?.kind === 'external' ? <ExternalLink size={18} /> : <Play size={18} />}
              <span>{parsed?.kind === 'external' ? 'Watch Video' : 'Play Story'}</span>
            </span>
          </button>
        )}
      </div>

      <div className="video-story-body">
        {item.projectTitle && (
          <span className="video-project-tag">{item.projectTitle}</span>
        )}
        <h3>{item.name}</h3>
        <p className="video-meta">
          {[item.role, item.company].filter(Boolean).join(' · ') || 'Client Partner'}
        </p>
        {item.content && <p className="video-caption">{item.content}</p>}
      </div>
    </article>
  )
}

const PROJECTS_PAGE_SIZE = 12

export default function OurWork() {
  const [page, setPage] = useState(0)
  const [filter, setFilter] = useState<WorkFilter>('ALL')
  const [fbName, setFbName] = useState('')
  const [fbRoleCompany, setFbRoleCompany] = useState('')
  const [fbProject, setFbProject] = useState('')
  const [fbReview, setFbReview] = useState('')
  const [fbError, setFbError] = useState('')

  const feedbackMessage = [
    'Client Review Submission — Velanture',
    `Name: ${fbName.trim() || '—'}`,
    `Role / Company: ${fbRoleCompany.trim() || '—'}`,
    `Project: ${fbProject.trim() || '—'}`,
    '',
    'Feedback:',
    fbReview.trim() || '—',
  ].join('\n')

  const feedbackEmailHref = buildEmailUrl(
    `Client Feedback${fbProject.trim() ? `: ${fbProject.trim()}` : ''} — ${BRAND.name}`,
    feedbackMessage,
  )
  const feedbackWhatsAppHref = buildWhatsAppUrl(feedbackMessage)

  const handleFeedbackClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!fbName.trim() || !fbReview.trim()) {
      e.preventDefault()
      setFbError('Please enter your name and review before sending.')
      return
    }
    setFbError('')
  }

  const paged = getPublishedProjectsPaged({ page, size: PROJECTS_PAGE_SIZE })
  const projects: Project[] = paged.content
  const totalPages = Math.max(1, paged.totalPages)
  const totalProjects = paged.totalElements
  const testimonials = getPublishedTestimonials()
  const services = getPublishedServices()

  const writtenReviews = testimonials.filter((t) => t.mediaType !== 'VIDEO')
  const videoStories = testimonials.filter((t) => t.mediaType === 'VIDEO' && parseVideoEmbed(t.videoUrl))

  const categoryCount =
    (totalProjects > 0 ? 1 : 0) +
    (writtenReviews.length > 0 ? 1 : 0) +
    (videoStories.length > 0 ? 1 : 0)

  const showProjects = filter === 'ALL' || filter === 'PROJECTS'
  const showWritten = (filter === 'ALL' || filter === 'WRITTEN') && writtenReviews.length > 0
  const showVideo = (filter === 'ALL' || filter === 'VIDEO') && videoStories.length > 0

  return (
    <section className="page-section our-work-page">
      <div className="page-heading">
        <p className="eyebrow">OUR WORK &amp; CLIENT OUTCOMES</p>
        <TextReveal
          text="Delivered platforms & client stories."
          as="h1"
          className="page-title"
          immediate
          accentLastWords={2}
        />
        <Reveal delayMs={150} immediate>
          <p className="page-intro">
            Explore production web software built by {BRAND.name} alongside genuine written feedback and client video stories.
          </p>
        </Reveal>
      </div>

      {categoryCount > 1 && (
        <div className="work-filter-bar" role="tablist" aria-label="Filter our work showcase">
          {(
            [
              ['ALL', `All (${totalProjects + writtenReviews.length + videoStories.length})`],
              ...(totalProjects > 0 ? ([['PROJECTS', `Projects (${totalProjects})`]] as Array<[WorkFilter, string]>) : []),
              ...(writtenReviews.length > 0 ? ([['WRITTEN', `Client Reviews (${writtenReviews.length})`]] as Array<[WorkFilter, string]>) : []),
              ...(videoStories.length > 0 ? ([['VIDEO', `Video Stories (${videoStories.length})`]] as Array<[WorkFilter, string]>) : []),
            ] as Array<[WorkFilter, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              className={`work-filter-pill ${filter === key ? 'active' : ''}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {showProjects && (
        <div className="work-subsection">
          <div className="section-subhead">
            <p className="eyebrow">{projects.length > 0 ? 'PORTFOLIO PROJECTS' : 'SOLUTION CAPABILITIES'}</p>
            <h2>
              {projects.length > 0 ? (
                <>Selected <span>case studies.</span></>
              ) : (
                <>What we build for <span>businesses.</span></>
              )}
            </h2>
          </div>

          {projects.length === 0 ? (
            <>
              <div className="editorial-work-grid">
                {services.map((service, index) => (
                  <Reveal key={service.id} delayMs={index * 55}>
                    <SpotlightCard className="editorial-work-card">
                      <div className="editorial-work-body">
                        <div className="editorial-work-meta">
                          <span>{service.startingPriceLabel || 'CUSTOM SCOPE'}</span>
                          {service.deliveryTimeline && <span>{service.deliveryTimeline}</span>}
                        </div>

                        <h3>
                          <Link to={`/services/${service.slug}`}>{service.title}</Link>
                        </h3>

                        <p>{service.shortDescription}</p>

                        {service.deliverables.length > 0 && (
                          <div className="editorial-work-context">
                            Deliverables: {service.deliverables.slice(0, 3).join(' · ')}
                          </div>
                        )}

                        <div className="editorial-work-footer">
                          <Link className="text-link" to={`/services/${service.slug}`}>
                            Explore Solution <ArrowUpRight size={15} />
                          </Link>
                        </div>
                      </div>
                    </SpotlightCard>
                  </Reveal>
                ))}
              </div>

              <div className="empty-state" style={{ marginTop: '28px', textAlign: 'left' }}>
                <p style={{ margin: '0 0 14px' }}>
                  Want to see a live walkthrough relevant to your industry? Reach out directly on WhatsApp or email and our team will share examples tailored to your requirements.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                  <WhatsAppContactButton label="Request Walkthrough on WhatsApp" />
                  <EmailContactButton label="Email Our Team" />
                </div>
              </div>
            </>
          ) : (
            <div className="editorial-work-grid">
              {projects.map((project, index) => (
                <Reveal key={project.id} delayMs={index * 60}>
                  <SpotlightCard className="editorial-work-card">
                    <Link
                      className="editorial-work-media"
                      to={`/projects/${project.slug}`}
                    >
                      {project.coverImage ? (
                        <img src={assetUrl(project.coverImage, 760)} alt={project.projectName} loading="lazy" />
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
                        <span>{project.clientName || (project.featured ? 'FEATURED' : 'SELECTED WORK')}</span>
                      </div>

                      <h3>
                        <Link
                          to={`/projects/${project.slug}`}
                        >
                          {project.projectName}
                        </Link>
                      </h3>

                      <p>{project.shortDescription}</p>

                      {(project.problemStatement?.trim() || project.roleSummary?.trim()) && (
                        <div className="editorial-work-context">
                          {project.problemStatement?.trim()
                            ? `Focus: ${project.problemStatement.trim()}`
                            : `Role: ${project.roleSummary?.trim()}`}
                        </div>
                      )}

                      <div className="editorial-work-footer">
                        <Link
                          className="text-link"
                          to={`/projects/${project.slug}`}
                        >
                          View Project <ArrowUpRight size={15} />
                        </Link>
                      </div>
                    </div>
                  </SpotlightCard>
                </Reveal>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <nav className="public-pagination-bar" aria-label="Projects pagination">
              <button
                type="button"
                className="btn-secondary public-pagination-btn"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
              >
                Previous
              </button>
              <span className="public-pagination-meta">
                Page {page + 1} of {totalPages} ({totalProjects} projects)
              </span>
              <button
                type="button"
                className="btn-secondary public-pagination-btn"
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page + 1 >= totalPages}
              >
                Next
              </button>
            </nav>
          )}
        </div>
      )}

      {showWritten && (
        <div className="work-subsection">
          <div className="section-subhead">
            <p className="eyebrow">CLIENT REVIEWS</p>
            <h2>
              What partners say <span>after launch.</span>
            </h2>
          </div>

          {writtenReviews.length === 0 ? (
            <div className="empty-state">Client reviews will appear here once published.</div>
          ) : (
            <div className="reviews-grid">
              {writtenReviews.map((review) => (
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
          )}
        </div>
      )}

      {showVideo && (
        <div className="work-subsection">
          <div className="section-subhead">
            <p className="eyebrow">VIDEO TESTIMONIALS</p>
            <h2>
              Verified video <span>stories.</span>
            </h2>
          </div>

          {videoStories.length === 0 ? (
            <div className="empty-state">
              Video stories will appear here whenever published by our team.
            </div>
          ) : (
            <div className="video-stories-grid">
              {videoStories.map((story) => (
                <VideoTestimonialCard key={story.id} item={story} />
              ))}
            </div>
          )}
        </div>
      )}

      <div className="work-subsection" id="leave-feedback">
        <div className="section-subhead">
          <p className="eyebrow">SHARE YOUR EXPERIENCE</p>
          <h2>
            Worked with us? <span>Leave feedback.</span>
          </h2>
        </div>

        <div className="contact-card">
          <div className="contact-form-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
            <div className="contact-field">
              <label htmlFor="fb-name">Your Name *</label>
              <input
                id="fb-name"
                type="text"
                placeholder="e.g. Rohan Mehta"
                value={fbName}
                onChange={(e) => {
                  setFbName(e.target.value)
                  if (fbError) setFbError('')
                }}
              />
            </div>

            <div className="contact-field">
              <label htmlFor="fb-company">Role &amp; Company</label>
              <input
                id="fb-company"
                type="text"
                placeholder="e.g. Founder, Nova_Petzlife"
                value={fbRoleCompany}
                onChange={(e) => setFbRoleCompany(e.target.value)}
              />
            </div>

            <div className="contact-field">
              <label htmlFor="fb-project">Project Name</label>
              <input
                id="fb-project"
                type="text"
                placeholder="e.g. Pet E-Commerce Shop"
                value={fbProject}
                onChange={(e) => setFbProject(e.target.value)}
              />
            </div>
          </div>

          <div className="contact-field" style={{ marginTop: '14px' }}>
            <label htmlFor="fb-review">Your Review *</label>
            <textarea
              id="fb-review"
              rows={3}
              placeholder="Share how the website or app helped your business and how our team communicated..."
              value={fbReview}
              onChange={(e) => {
                setFbReview(e.target.value)
                if (fbError) setFbError('')
              }}
            />
          </div>

          {fbError && (
            <p role="alert" style={{ margin: '10px 0 0', fontSize: '13.5px', color: 'var(--status-error-text)' }}>
              {fbError}
            </p>
          )}

          <div className="hero-actions" style={{ marginTop: '18px', flexWrap: 'wrap', gap: '12px' }}>
            <a
              className="button primary"
              href={feedbackEmailHref}
              onClick={handleFeedbackClick}
            >
              <Mail size={16} />
              Send Feedback via Email
              <ArrowUpRight size={15} />
            </a>
            <a
              className="button secondary whatsapp-btn"
              href={feedbackWhatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleFeedbackClick}
            >
              <MessageCircle size={16} />
              Send via WhatsApp
              <ArrowUpRight size={15} />
            </a>
          </div>

          <p className="form-legal-note" style={{ marginTop: '14px' }}>
            Sent directly to our inbox—no account required, and our team verifies every review before publishing.
          </p>
        </div>
      </div>

      <div className="about-cta-row" style={{ marginTop: '48px' }}>
        <Link className="button primary" to="/request-quote">
          Request a Quote <ArrowUpRight size={16} />
        </Link>
        <Link className="button secondary" to="/pricing">
          Explore INR Pricing
        </Link>
      </div>
    </section>
  )
}
