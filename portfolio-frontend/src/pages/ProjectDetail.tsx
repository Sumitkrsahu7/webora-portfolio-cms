import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Github,
  Globe,
  Layers3,
} from 'lucide-react'
import { assetUrl, getProject, getProjectsPaged } from '../api'
import CtaBand from '../components/CtaBand'
import { BRAND } from '../config/brand'
import { setDocumentSeo } from '../hooks/useRouteSeo'
import { Magnetic, Reveal, TextReveal } from '../motion'
import type { Project } from '../types'
import { formatMonthYear, isSafeExternalUrl } from '../utils'

export default function ProjectDetail() {
  const { slug } = useParams()
  const [project, setProject] = useState<Project | null>(null)
  const [allProjects, setAllProjects] = useState<Project[]>([])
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

        return getProjectsPaged({
          category: data.category || undefined,
          page: 0,
          size: 6,
        })
          .then(async (paged) => {
            if (!active) return
            const sameCat = paged.content.filter((item) => item.status === 'PUBLISHED')
            if (sameCat.length >= 3 || !data.category) {
              setAllProjects(sameCat)
              return
            }
            const general = await getProjectsPaged({ page: 0, size: 4 })
            if (active) {
              const merged = [...sameCat]
              for (const candidate of general.content) {
                if (
                  candidate.status === 'PUBLISHED' &&
                  !merged.some((existing) => existing.id === candidate.id)
                ) {
                  merged.push(candidate)
                }
              }
              setAllProjects(merged)
            }
          })
          .catch(() => {})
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

  const relatedProjects = useMemo(() => {
    if (!project || allProjects.length === 0) return []
    const others = allProjects.filter((p) => p.id !== project.id && p.slug !== project.slug)
    const sameCategory = project.category
      ? others.filter((p) => (p.category || '').toLowerCase() === project.category!.toLowerCase())
      : []
    const fallback = others.filter((p) => !sameCategory.some((s) => s.id === p.id))
    return [...sameCategory, ...fallback].slice(0, 2)
  }, [project, allProjects])

  if (loading) {
    return (
      <section className="page-section">
        <div className="empty-state">Loading case study...</div>
      </section>
    )
  }

  if (error || !project) {
    return (
      <section className="page-section">
        <div className="empty-state error-state">{error || 'Project not found.'}</div>
        <Link className="button secondary" to="/our-work" style={{ marginTop: '16px' }}>
          <ArrowLeft size={15} /> Back to our work
        </Link>
      </section>
    )
  }

  const shortDesc = project.shortDescription?.trim() || ''
  const fullDesc = project.fullDescription?.trim() || ''
  const hasDistinctFullDesc = Boolean(
    fullDesc && fullDesc.toLowerCase() !== shortDesc.toLowerCase(),
  )
  const heroIntro = shortDesc || fullDesc

  const hasHeroImage = Boolean(
    project.thumbnailUrl && isSafeExternalUrl(project.thumbnailUrl, true),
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

  const problem = project.problemStatement?.trim() || ''
  const solution = project.solutionSummary?.trim() || ''
  const role = project.roleSummary?.trim() || ''
  const outcome = project.outcomeMetrics?.trim() || ''
  const hasCaseStudyNarrative = Boolean(problem || solution || role || outcome)

  const galleryImages = (project.images || []).filter(
    (img) =>
      isSafeExternalUrl(img.imageUrl, true) &&
      img.imageUrl.trim() !== (project.thumbnailUrl || '').trim(),
  )

  const hasLiveUrl = isSafeExternalUrl(project.liveUrl)
  const hasGithubUrl = isSafeExternalUrl(project.githubUrl)

  return (
    <>
      <article className="case-study-shell">
        {/* A. Breadcrumb Navigation */}
        <nav className="cs-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link to="/our-work">Our Work</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page">{project.title}</span>
        </nav>

        {/* B. Balanced Compact Case-Study Hero */}
        <header className={`cs-hero ${hasHeroImage ? 'has-media' : ''}`}>
          <div className="cs-hero-copy">
            <div className="cs-badges">
              <span className="cs-badge cs-badge-indigo">
                {project.category || 'Project Case Study'}
              </span>
              {project.clientName?.trim() && (
                <span className="cs-badge cs-badge-teal">
                  <Building2 size={13} aria-hidden="true" /> {project.clientName.trim()}
                </span>
              )}
              {timelineLabel && (
                <span className="cs-badge cs-badge-neutral">
                  <Calendar size={13} aria-hidden="true" /> {timelineLabel}
                </span>
              )}
            </div>

            <TextReveal text={project.title} as="h1" className="cs-title" immediate />

            {heroIntro && <p className="cs-intro">{heroIntro}</p>}

            <div className="cs-hero-actions">
              <Magnetic strength={0.14}>
                <Link
                  className="button primary"
                  to={`/request-quote?service=${encodeURIComponent(project.category || project.title)}`}
                >
                  Discuss a similar project <ArrowUpRight size={16} />
                </Link>
              </Magnetic>

              {hasLiveUrl && (
                <a
                  className="button secondary"
                  href={project.liveUrl!.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Globe size={15} /> Visit live site
                </a>
              )}

              {hasGithubUrl && (
                <a
                  className="button secondary"
                  href={project.githubUrl!.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Github size={15} /> Source code
                </a>
              )}
            </div>
          </div>

          {hasHeroImage && (
            <Reveal variant="scale" delayMs={90} immediate className="cs-hero-media-frame">
              <img
                src={assetUrl(project.thumbnailUrl!, 1100)}
                alt={project.title}
                className="cs-hero-image"
              />
            </Reveal>
          )}
        </header>

        {/* C. Overview & Quick Fact Strip */}
        {(hasDistinctFullDesc || (project.technologies && project.technologies.length > 0)) && (
          <section className="cs-overview-band" aria-labelledby="cs-overview-heading">
            <div className="cs-overview-main">
              <p className="eyebrow">PROJECT OVERVIEW</p>
              <h2 id="cs-overview-heading">Understanding the build &amp; purpose</h2>
              <p className="cs-prose">
                {hasDistinctFullDesc ? fullDesc : shortDesc}
              </p>
            </div>

            {project.technologies && project.technologies.length > 0 && (
              <aside className="cs-tech-panel">
                <h3>Technologies &amp; Capabilities Used</h3>
                <div className="cs-tech-tags">
                  {project.technologies.map((tech) => (
                    <span key={tech} className="cs-tech-pill">
                      <CheckCircle2 size={13} aria-hidden="true" />
                      {tech}
                    </span>
                  ))}
                </div>
              </aside>
            )}
          </section>
        )}

        {/* D. Problem, Solution, Role & Outcome Chapters (V17 CMS Fields) */}
        {hasCaseStudyNarrative && (
          <section className="cs-chapters" aria-label="Case study details">
            {problem && (
              <Reveal className="cs-chapter cs-chapter-coral">
                <span className="cs-chapter-kicker">01 · THE PROBLEM</span>
                <h2>What challenge needed solving</h2>
                <p>{problem}</p>
              </Reveal>
            )}

            {role && (
              <Reveal delayMs={50} className="cs-chapter cs-chapter-indigo">
                <span className="cs-chapter-kicker">02 · OUR APPROACH &amp; CONTRIBUTION</span>
                <h2>How {BRAND.shortName} approached the work</h2>
                <p>{role}</p>
              </Reveal>
            )}

            {solution && (
              <Reveal delayMs={90} className="cs-chapter cs-chapter-teal">
                <span className="cs-chapter-kicker">03 · THE SOLUTION DELIVERED</span>
                <h2>What we built &amp; put in place</h2>
                <p>{solution}</p>
              </Reveal>
            )}

            {outcome && (
              <Reveal delayMs={130} className="cs-chapter cs-chapter-outcome">
                <span className="cs-chapter-kicker">04 · OUTCOME &amp; VALUE</span>
                <h2>Measured result &amp; impact</h2>
                <p>{outcome}</p>
              </Reveal>
            )}
          </section>
        )}

        {/* E. Deduplicated Multi-Image Gallery */}
        {galleryImages.length > 0 && (
          <section className="cs-gallery-section" aria-labelledby="cs-gallery-heading">
            <div className="cs-section-subhead">
              <p className="eyebrow">PROJECT SCREENS</p>
              <h2 id="cs-gallery-heading">Visual highlights</h2>
            </div>

            <div className="cs-gallery-grid">
              {galleryImages.map((image, idx) => (
                <Reveal key={image.id} delayMs={idx * 50} className="cs-gallery-item">
                  <img
                    src={assetUrl(image.imageUrl, 1000)}
                    alt={image.altText || `${project.title} preview ${idx + 1}`}
                    loading="lazy"
                  />
                  {image.altText && <figcaption>{image.altText}</figcaption>}
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* F. Related Projects */}
        {relatedProjects.length > 0 && (
          <section className="cs-related-section" aria-labelledby="cs-related-heading">
            <div className="section-heading" style={{ marginBottom: '20px' }}>
              <div>
                <p className="eyebrow">MORE FROM OUR WORK</p>
                <h2 id="cs-related-heading">
                  Related <span>projects</span>
                </h2>
              </div>
              <Link className="text-link" to="/our-work">
                Explore all work <ArrowUpRight size={15} />
              </Link>
            </div>

            <div className="cs-related-grid">
              {relatedProjects.map((rel) => (
                <article key={rel.id} className="editorial-work-card">
                  <Link className="editorial-work-media" to={`/projects/${rel.slug}`}>
                    {rel.thumbnailUrl && isSafeExternalUrl(rel.thumbnailUrl, true) ? (
                      <img
                        src={assetUrl(rel.thumbnailUrl, 760)}
                        alt={rel.title}
                        loading="lazy"
                      />
                    ) : (
                      <div className="image-placeholder">
                        <Layers3 size={30} />
                        <span>PROJECT PREVIEW</span>
                      </div>
                    )}
                  </Link>

                  <div className="editorial-work-body">
                    <div className="editorial-work-meta">
                      <span>{rel.category || 'CASE STUDY'}</span>
                      {rel.clientName && <span>{rel.clientName}</span>}
                    </div>
                    <h3>
                      <Link to={`/projects/${rel.slug}`}>{rel.title}</Link>
                    </h3>
                    <p>{rel.shortDescription}</p>
                    <div className="editorial-work-footer">
                      <Link className="text-link" to={`/projects/${rel.slug}`}>
                        View Case Study <ArrowUpRight size={15} />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </article>

      {/* G. Contextual Closing CTA */}
      <CtaBand
        eyebrow="START YOUR PROJECT"
        headline="Interested in building something similar?"
        accentWords={2}
        description={`Tell the ${BRAND.name} team about your goals, and we will help shape a practical solution tailored to your business.`}
        primaryLabel="Request a Quote"
        primaryTo={`/request-quote?service=${encodeURIComponent(project.category || project.title)}`}
      />
    </>
  )
}
