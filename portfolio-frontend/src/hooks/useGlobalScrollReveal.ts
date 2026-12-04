import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useReducedMotion } from '../motion'

const REVEAL_SELECTOR = [
  '#main-content .section-heading',
  '#main-content .section-subhead',
  '#main-content .page-hero',
  '#main-content .service-card',
  '#main-content .service-catalogue-row',
  '#main-content .editorial-work-card',
  '#main-content .pricing-card',
  '#main-content .policy-card',
  '#main-content .faq-item',
  '#main-content .team-card',
  '#main-content .timeline-item',
  '#main-content .contact-card',
  '#main-content .quote-aside-card',
  '#main-content .cs-chapter-card',
  '#main-content .review-card',
  '#main-content .starter-shell',
  '#main-content .process-stage-showcase',
  '#main-content .solve-deck-grid',
  '#main-content .why-bento-card',
  '#main-content .home-pricing-strip',
  '#main-content .cta-band',
].join(', ')

/**
 * Automatically applies smooth scroll-triggered entrance animations across all pages
 * and viewports (mobile, tablet, desktop), including asynchronously loaded CMS content
 * and lazy-loaded route chunks.
 */
export function useGlobalScrollReveal() {
  const { pathname } = useLocation()
  const reduced = useReducedMotion()

  useEffect(() => {
    const main = document.getElementById('main-content')
    if (!main) return

    if (reduced || typeof IntersectionObserver === 'undefined') {
      main.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach((el) => {
        el.classList.add('scroll-reveal-item', 'is-in-view')
      })
      return
    }

    const revealVisible = () => {
      const vh = window.innerHeight || 800
      main.querySelectorAll<HTMLElement>('.scroll-reveal-item:not(.is-in-view)').forEach((el) => {
        const rect = el.getBoundingClientRect()
        if (rect.top <= vh * 0.96 && rect.bottom >= -40) {
          el.classList.add('is-in-view')
        }
      })
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.intersectionRatio > 0) {
            entry.target.classList.add('is-in-view')
            observer.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.02, rootMargin: '40px 0px -12px 0px' },
    )

    const registerAll = () => {
      main.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach((el) => {
        if (
          el.classList.contains('motion-reveal') ||
          el.closest('.card-stack-layer') ||
          el.closest('.agency-hero')
        ) {
          return
        }
        if (!el.classList.contains('scroll-reveal-item')) {
          el.classList.add('scroll-reveal-item')
        }
        if (!el.classList.contains('is-in-view')) {
          observer.observe(el)
        }
      })
      revealVisible()
    }

    registerAll()

    // Re-scan when lazy route chunks or async CMS data mount
    const mutationObserver = new MutationObserver(() => {
      window.requestAnimationFrame(registerAll)
    })
    mutationObserver.observe(main, { childList: true, subtree: true })

    window.addEventListener('scroll', revealVisible, { passive: true })
    window.addEventListener('resize', revealVisible, { passive: true })

    // Safety fallback for elements after route mount
    const safetyTimer = window.setTimeout(revealVisible, 600)

    return () => {
      observer.disconnect()
      mutationObserver.disconnect()
      window.removeEventListener('scroll', revealVisible)
      window.removeEventListener('resize', revealVisible)
      window.clearTimeout(safetyTimer)
    }
  }, [pathname, reduced])
}
