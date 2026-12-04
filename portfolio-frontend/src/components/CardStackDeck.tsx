import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useReducedMotion } from '../motion'

interface CardStackDeckProps<T> {
  items: T[]
  getKey: (item: T, index: number) => string | number
  renderCard: (item: T, index: number) => ReactNode
  intervalMs?: number
  ariaLabel: string
}

/**
 * 3D stacked card deck where cards sit one on top of another.
 * Automatically cycles to the next card every `intervalMs` (default 3000ms)
 * with a smooth 3D depth transition, pausing on hover or touch.
 */
export default function CardStackDeck<T>({
  items,
  getKey,
  renderCard,
  intervalMs = 3000,
  ariaLabel,
}: CardStackDeckProps<T>) {
  const [activeIdx, setActiveIdx] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduced = useReducedMotion()
  const touchStartX = useRef<number | null>(null)
  const total = items.length

  const safeActive = total > 0 ? activeIdx % total : 0

  useEffect(() => {
    if (reduced || paused || total <= 1) return
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % total)
    }, intervalMs)
    return () => window.clearInterval(timer)
  }, [reduced, paused, total, intervalMs])

  if (total === 0) return null

  const goNext = () => setActiveIdx((prev) => (prev + 1) % total)
  const goPrev = () => setActiveIdx((prev) => (prev - 1 + total) % total)

  const handleTouchStart = (e: React.TouchEvent) => {
    setPaused(true)
    touchStartX.current = e.touches[0]?.clientX ?? null
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartX.current
    const endX = e.changedTouches[0]?.clientX ?? null
    if (startX !== null && endX !== null) {
      const diff = startX - endX
      if (Math.abs(diff) > 36) {
        if (diff > 0) goNext()
        else goPrev()
      }
    }
    touchStartX.current = null
    window.setTimeout(() => setPaused(false), 1800)
  }

  return (
    <div
      className="card-stack-deck"
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="card-stack-viewport">
        {items.map((item, idx) => {
          const offset = (idx - safeActive + total) % total
          let stackState = 'is-hidden'
          if (offset === 0) stackState = 'is-front'
          else if (offset === 1) stackState = 'is-second'
          else if (offset === 2) stackState = 'is-third'
          else if (offset === total - 1 && total > 3) stackState = 'is-exiting'

          return (
            <div
              key={getKey(item, idx)}
              className={`card-stack-layer ${stackState}`}
              aria-hidden={offset !== 0}
              onClick={offset !== 0 ? goNext : undefined}
            >
              {renderCard(item, idx)}
            </div>
          )
        })}
      </div>

      {total > 1 && (
        <div className="card-stack-controls">
          <button
            type="button"
            className="stack-nav-btn"
            aria-label="Previous card"
            onClick={goPrev}
          >
            <ChevronLeft size={16} />
          </button>

          <div className="stack-dots" role="tablist" aria-label="Select card">
            {items.map((item, idx) => (
              <button
                key={getKey(item, idx)}
                type="button"
                role="tab"
                aria-selected={idx === safeActive}
                aria-label={`Card ${idx + 1} of ${total}`}
                className={`stack-dot ${idx === safeActive ? 'is-active' : ''}`}
                onClick={() => setActiveIdx(idx)}
              />
            ))}
          </div>

          <button
            type="button"
            className="stack-nav-btn"
            aria-label="Next card"
            onClick={goNext}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
