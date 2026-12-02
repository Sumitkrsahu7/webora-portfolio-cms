import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ExternalLink, Layers3, Play, Quote } from 'lucide-react'
import {
  assetUrl,
  getProjectsPaged,
  getTestimonials,
  prefetchProject,
  subscribeApiCache,
  type PageResponse,
  type Testimonial,
} from '../api'
import type { Project } from '../types'
import { BRAND } from '../config/brand'
import { Reveal, SpotlightCard, TextReveal } from '../motion'
import { parseVideoEmbed } from '../utils'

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
  const [projects, setProjects] = useState<Project[]>([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalProjects, setTotalProjects] = useState(0)
  const [projectsLoading, setProjectsLoading] = useState(false)
  const [testimonials, setTestimonials] = useState<Testimonial[]>([])
  const [filter, setFilter] = useState<WorkFilter>('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const pageReqSeqRef = useRef(0)

  useEffect(() => {
    let active = true

    getTestimonials()
      .then((data) => {
        if (!active) return
        setTestimonials(
          data
            .filter((t) => t.published)
            .sort((a, b) => a.displayOrder - b.displayOrder)
        )
      })
      .catch(() => {
        if (active) setError((prev) => prev || 'Some portfolio items could not be loaded right now.')
      })

    const unsubTest = subscribeApiCache<Testimonial[]>('/public/testimonials', (data) => {
      if (active) {
        setTestimonials(
          data
            .filter((t) => t.published)
            .sort((a, b) => a.displayOrder - b.displayOrder)
        )
      }
    })

    return () => {
      active = false
      unsubTest()
    }
  }, [])

  useEffect(() => {
    let active = true
    const reqSeq = ++pageReqSeqRef.current
    setProjectsLoading(true)

    const applyPagedProjects = (paged: PageResponse<Project>) => {
      if (!active || reqSeq !== pageReqSeqRef.current) return
      setProjects(paged.content.filter((p) => p.status === 'PUBLISHED'))
      setTotalPages(Math.max(1, paged.totalPages))
      setTotalProjects(paged.totalElements)
    }

    getProjectsPaged({ page, size: PROJECTS_PAGE_SIZE })
      .then((paged) => {
        applyPagedProjects(paged)
        if (active && reqSeq === pageReqSeqRef.current) {
          setError('')
        }
      })
      .catch(() => {
        if (active && reqSeq === pageReqSeqRef.current) {
          setError('Some portfolio items could not be loaded right now.')
        }
      })
      .finally(() => {
        if (active && reqSeq === pageReqSeqRef.current) {
          setProjectsLoading(false)
          setLoading(false)
        }
      })

    const unsubProj = subscribeApiCache<PageResponse<Project>>(
      `/public/projects/paged?page=${page}&size=${PROJECTS_PAGE_SIZE}`,
      applyPagedProjects,
    )

    return () => {
      active = false
      unsubProj()
    }
  }, [page])

  const writtenReviews = testimonials.filter((t) => t.mediaType !== 'VIDEO')
  const videoStories = testimonials.filter((t) => t.mediaType === 'VIDEO' && parseVideoEmbed(t.videoUrl))

  const showProjects = filter === 'ALL' || filter === 'PROJECTS'
  const showWritten = filter === 'ALL' || filter === 'WRITTEN'
  const showVideo = filter === 'ALL' || filter === 'VIDEO'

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

      <div className="work-filter-bar" role="tablist" aria-label="Filter our work showcase">
        {(
          [
            ['ALL', `All (${totalProjects + writtenReviews.length + videoStories.length})`],
            ['PROJECTS', `Projects (${totalProjects})`],
            ['WRITTEN', `Client Reviews (${writtenReviews.length})`],
            ['VIDEO', `Video Stories (${videoStories.length})`],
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

      {error && <div className="empty-state error-state" style={{ marginBottom: '28px' }}>{error}</div>}

      {loading && (
        <div className="project-grid page-project-grid" aria-busy="true">
          {[1, 2, 3].map((i) => (
            <div className="project-card skeleton-shimmer" style={{ minHeight: '300px' }} key={i} />
          ))}
        </div>
      )}

      {!loading && showProjects && (
        <div className="work-subsection">
          <div className="section-subhead">
            <p className="eyebrow">PORTFOLIO PROJECTS</p>
            <h2>
              Selected <span>case studies.</span>
            </h2>
          </div>

          {projects.length === 0 ? (
            <div className="empty-state">No published projects are available yet.</div>
          ) : (
            <div className="editorial-work-grid">
              {projects.map((project, index) => (
                <Reveal key={project.id} delayMs={index * 60}>
                  <SpotlightCard className="editorial-work-card">
                    <Link
                      className="editorial-work-media"
                      to={`/projects/${project.slug}`}
                      onPointerEnter={() => prefetchProject(project.slug)}
                      onFocus={() => prefetchProject(project.slug)}
                    >
                      {project.thumbnailUrl ? (
                        <img src={assetUrl(project.thumbnailUrl, 760)} alt={project.title} loading="lazy" />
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
                          onPointerEnter={() => prefetchProject(project.slug)}
                        >
                          {project.title}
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
                          onPointerEnter={() => prefetchProject(project.slug)}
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
                disabled={page === 0 || projectsLoading}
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
                disabled={page + 1 >= totalPages || projectsLoading}
              >
                Next
              </button>
            </nav>
          )}
        </div>
      )}

      {!loading && showWritten && (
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

      {!loading && showVideo && (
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
