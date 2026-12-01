import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, Calendar, Github, Globe } from 'lucide-react'
import { getProject, assetUrl } from '../api'
import { BRAND } from '../config/brand'
import { setDocumentSeo } from '../hooks/useRouteSeo'
import { Reveal, SpotlightCard, TextReveal } from '../motion'
import type { Project } from '../types'
import { formatMonthYear, isSafeExternalUrl } from '../utils'

export default function ProjectDetail() {
  const { slug } = useParams()
  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!slug) return
    let active = true
    setLoading(true)
    setError('')

    getProject(slug)
      .then((data) => {
        if (!active) return
        setProject(data)
        setDocumentSeo({
          title: `${data.title} — ${BRAND.name}`,
          description: data.shortDescription || data.fullDescription || BRAND.description,
        })
      })
      .catch(() => {
        if (active) setError('This project could not be found.')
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
        <div className="empty-state">Loading project...</div>
      </section>
    )
  }

  if (error || !project) {
    return (
      <section className="page-section">
        <div className="empty-state error-state">{error || 'Project not found.'}</div>
        <Link className="text-link" to="/our-work">
          <ArrowLeft size={15} /> Back to our work
        </Link>
      </section>
    )
  }

  const shortDesc = project.shortDescription?.trim() || ''
  const fullDesc = project.fullDescription?.trim() || ''
  const hasDistinctFullDescription = Boolean(
    fullDesc && fullDesc.toLowerCase() !== shortDesc.toLowerCase()
  )

  const hasCaseStudyFields = Boolean(
    project.problemStatement?.trim() ||
    project.solutionSummary?.trim() ||
    project.roleSummary?.trim() ||
    project.outcomeMetrics?.trim()
  )

  const timelineLabel =
    project.startDate || project.completionDate
      ? [
          project.startDate ? formatMonthYear(project.startDate) : '',
          project.completionDate ? formatMonthYear(project.completionDate) : 'Ongoing',
        ]
          .filter(Boolean)
          .join(' — ')
      : ''

  return (
    <article className="detail">
      <Link className="back-link" to="/our-work">
        <ArrowLeft size={15} /> All work
      </Link>
      <p className="eyebrow">{project.category || 'PROJECT'}</p>
      <TextReveal text={project.title} as="h1" immediate />
      {shortDesc && (
        <Reveal delayMs={130} immediate>
          <p className="detail-intro">{shortDesc}</p>
        </Reveal>
      )}

      {(timelineLabel || project.clientName) && (
        <div className="project-timeline-meta">
          {project.clientName && <span>CLIENT: {project.clientName}</span>}
          {project.clientName && timelineLabel && <span>·</span>}
          {timelineLabel && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Calendar size={13} /> {timelineLabel}
            </span>
          )}
        </div>
      )}

      {project.thumbnailUrl && isSafeExternalUrl(project.thumbnailUrl, true) && (
        <Reveal variant="image" delayMs={160} immediate>
          <img className="detail-image" src={assetUrl(project.thumbnailUrl, 1400)} alt={project.title} />
        </Reveal>
      )}

      {hasCaseStudyFields && (
        <div className="case-study-grid">
          {project.problemStatement?.trim() && (
            <Reveal delayMs={40}>
              <SpotlightCard as="section" className="case-study-card">
                <h2>Business Problem</h2>
                <p>{project.problemStatement.trim()}</p>
              </SpotlightCard>
            </Reveal>
          )}
          {project.solutionSummary?.trim() && (
            <Reveal delayMs={90}>
              <SpotlightCard as="section" className="case-study-card">
                <h2>Solution Delivered</h2>
                <p>{project.solutionSummary.trim()}</p>
              </SpotlightCard>
            </Reveal>
          )}
          {project.roleSummary?.trim() && (
            <Reveal delayMs={140}>
              <SpotlightCard as="section" className="case-study-card">
                <h2>Our Team&apos;s Role</h2>
                <p>{project.roleSummary.trim()}</p>
              </SpotlightCard>
            </Reveal>
          )}
          {project.outcomeMetrics?.trim() && (
            <Reveal delayMs={190}>
              <SpotlightCard as="section" className="case-study-card">
                <h2>Outcome &amp; Impact</h2>
                <p>{project.outcomeMetrics.trim()}</p>
              </SpotlightCard>
            </Reveal>
          )}
        </div>
      )}

      <div className="detail-body">
        <div>
          {hasDistinctFullDescription && (
            <p className="detail-full-description">{fullDesc}</p>
          )}
          {!shortDesc && fullDesc && !hasDistinctFullDescription && (
            <p className="detail-intro">{fullDesc}</p>
          )}

          {project.images && project.images.length > 0 && (
            <div className="detail-gallery">
              {project.images
                .filter((image) => isSafeExternalUrl(image.imageUrl, true))
                .map((image) => (
                  <img
                    key={image.id}
                    src={assetUrl(image.imageUrl, 1400)}
                    alt={image.altText || project.title}
                    loading="lazy"
                  />
                ))}
            </div>
          )}
        </div>

        <aside>
          <p className="eyebrow">TECHNOLOGIES</p>
          <div className="tags">
            {project.technologies?.map((technology) => (
              <span key={technology}>{technology}</span>
            ))}
          </div>

          <div className="detail-links">
            {isSafeExternalUrl(project.liveUrl) && (
              <a
                className="button primary"
                href={project.liveUrl!.trim()}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Globe size={16} /> Live application
              </a>
            )}

            {isSafeExternalUrl(project.githubUrl) && (
              <a
                className="button secondary"
                href={project.githubUrl!.trim()}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Github size={16} /> Source repository
              </a>
            )}
          </div>
        </aside>
      </div>

      <div className="project-detail-cta">
        <div>
          <h2>Planning a similar project?</h2>
          <p>Share your requirements with the {BRAND.name} team for a tailored estimate and timeline.</p>
        </div>
        <Link
          className="button primary"
          to={`/request-quote?service=${encodeURIComponent(project.category || project.title)}`}
        >
          Request a Quote <ArrowUpRight size={16} />
        </Link>
      </div>
    </article>
  )
}
