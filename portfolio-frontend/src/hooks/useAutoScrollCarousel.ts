import { useEffect, useRef } from 'react'
import { useReducedMotion } from '../motion'

/**
 * Smoothly auto-scrolls a horizontal overflow container to the right every `intervalMs`
 * (default 3000ms), looping back to the start and pausing during user interaction.
 */
export function useAutoScrollCarousel<T extends HTMLElement>(
  itemCount: number,
  intervalMs = 3000,
) {
  const ref = useRef<T | null>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!el || reduced || itemCount <= 1) return

    let paused = false
    let resumeTimer: number | null = null

    const pause = () => {
      paused = true
      if (resumeTimer) window.clearTimeout(resumeTimer)
      resumeTimer = window.setTimeout(() => {
        paused = false
      }, 4500)
    }

    const onEnter = () => {
      paused = true
    }
    const onLeave = () => {
      paused = false
    }

    el.addEventListener('pointerdown', pause, { passive: true })
    el.addEventListener('touchstart', pause, { passive: true })
    el.addEventListener('mouseenter', onEnter, { passive: true })
    el.addEventListener('mouseleave', onLeave, { passive: true })

    const timer = window.setInterval(() => {
      if (paused || !el) return
      const maxScroll = el.scrollWidth - el.clientWidth
      if (maxScroll <= 8) return

      const firstCard = el.firstElementChild as HTMLElement | null
      const step = firstCard ? firstCard.offsetWidth + 14 : Math.max(260, el.clientWidth * 0.8)

      if (el.scrollLeft + step >= maxScroll - 8) {
        el.scrollTo({ left: 0, behavior: 'smooth' })
      } else {
        el.scrollBy({ left: step, behavior: 'smooth' })
      }
    }, intervalMs)

    return () => {
      window.clearInterval(timer)
      if (resumeTimer) window.clearTimeout(resumeTimer)
      el.removeEventListener('pointerdown', pause)
      el.removeEventListener('touchstart', pause)
      el.removeEventListener('mouseenter', onEnter)
      el.removeEventListener('mouseleave', onLeave)
    }
  }, [itemCount, intervalMs, reduced])

  return ref
}
