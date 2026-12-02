
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Layers3 } from 'lucide-react'
import { getProjectsPaged, assetUrl, prefetchProject, subscribeApiCache, type PageResponse } from '../api'
import { BRAND } from '../config/brand'
import type { Project } from '../types'

const PROJECTS_PAGE_SIZE = 12

export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalProjects, setTotalProjects] = useState(0)
  const [pageLoading, setPageLoading] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const reqSeqRef = useRef(0)

  useEffect(() => {
    let active = true
    const reqSeq = ++reqSeqRef.current
    setPageLoading(true)

    const applyPaged = (paged: PageResponse<Project>) => {
      if (!active || reqSeq !== reqSeqRef.current) return
      setProjects(paged.content.filter((p) => p.status === 'PUBLISHED'))
      setTotalPages(Math.max(1, paged.totalPages))
      setTotalProjects(paged.totalElements)
    }

    getProjectsPaged({ page, size: PROJECTS_PAGE_SIZE })
      .then((paged) => {
        applyPaged(paged)
        if (active && reqSeq === reqSeqRef.current) setError('')
      })
      .catch(() => {
        if (active && reqSeq === reqSeqRef.current) setError('Unable to load projects. Please try again later.')
      })
      .finally(() => {
        if (active && reqSeq === reqSeqRef.current) {
          setPageLoading(false)
          setLoading(false)
        }
      })

    const unsubscribe = subscribeApiCache<PageResponse<Project>>(
      `/public/projects/paged?page=${page}&size=${PROJECTS_PAGE_SIZE}`,
      applyPaged,
    )

    return () => {
      active = false
      unsubscribe()
    }
  }, [page])

  return (
    <section className="page-section">
      <p className="eyebrow">OUR WORK</p>
      <h1 className="page-title">Selected <span>projects.</span></h1>
      <p className="page-intro">
        A collection of projects and digital solutions published by {BRAND.name}.
      </p>

      {loading && (
        <div className="project-grid page-project-grid" aria-busy="true" aria-label="Loading projects">
          {[1, 2, 3, 4].map((i) => (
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
      {!loading && !error && projects.length === 0 && (
        <div className="empty-state">No published projects are available yet.</div>
      )}

      {!loading && !error && projects.length > 0 && (
        <div className="project-grid page-project-grid">
          {projects.map((project) => (
            <article className="project-card" key={project.id}>
              <Link
                className="project-image"
                to={`/projects/${project.slug}`}
                onPointerEnter={() => prefetchProject(project.slug)}
                onFocus={() => prefetchProject(project.slug)}
              >
                {project.thumbnailUrl ? (
                  <img src={assetUrl(project.thumbnailUrl, 800)} alt={project.title} loading="lazy" />
                ) : (
                  <div className="image-placeholder">
                    <Layers3 size={38} />
                    <span>PROJECT PREVIEW</span>
                  </div>
                )}
                <span className="image-arrow"><ArrowUpRight size={19} /></span>
              </Link>
              <div className="project-meta">
                <span>{project.category || 'PROJECT'}</span>
                <span>{project.featured ? 'FEATURED' : 'SELECTED WORK'}</span>
              </div>
              <h3><Link to={`/projects/${project.slug}`}>{project.title}</Link></h3>
              <p>{project.shortDescription}</p>
              <div className="tags">
                {project.technologies?.map((tag) => <span key={tag}>{tag}</span>)}
              </div>
            </article>
          ))}
        </div>
      )}

      {!loading && !error && totalPages > 1 && (
        <nav className="public-pagination-bar" aria-label="Projects pagination">
          <button
            type="button"
            className="btn-secondary public-pagination-btn"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0 || pageLoading}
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
            disabled={page + 1 >= totalPages || pageLoading}
          >
            Next
          </button>
        </nav>
      )}
    </section>
  )
}
