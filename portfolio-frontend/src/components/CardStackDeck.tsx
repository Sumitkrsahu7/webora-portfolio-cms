import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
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
 * with a smooth 3D depth transition, pausing on hover, touch, or keyboard focus.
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
  const deckRef = useRef<HTMLDivElement | null>(null)
  const dotRefs = useRef<Array<HTMLButtonElement | null>>([])
  const baseId = useId()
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

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!deckRef.current?.contains(e.relatedTarget as Node | null)) {
      setPaused(false)
    }
  }

  const handleDotKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let next = -1
    if (e.key === 'ArrowRight') next = (idx + 1) % total
    else if (e.key === 'ArrowLeft') next = (idx - 1 + total) % total
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = total - 1

    if (next >= 0) {
      e.preventDefault()
      setActiveIdx(next)
      dotRefs.current[next]?.focus()
    }
  }

  return (
    <div
      ref={deckRef}
      className="card-stack-deck"
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={handleBlur}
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

          const isHiddenLayer = offset !== 0

          return (
            <div
              key={getKey(item, idx)}
              id={`${baseId}-panel-${idx}`}
              role="tabpanel"
              aria-labelledby={`${baseId}-tab-${idx}`}
              ref={(el) => {
                if (el) el.inert = isHiddenLayer
              }}
              className={`card-stack-layer ${stackState}`}
              aria-hidden={isHiddenLayer}
              onClick={isHiddenLayer ? goNext : undefined}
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
            <ChevronLeft size={16} aria-hidden="true" />
          </button>

          <div className="stack-dots" role="tablist" aria-label="Select card">
            {items.map((item, idx) => {
              const selected = idx === safeActive
              return (
                <button
                  key={getKey(item, idx)}
                  ref={(el) => {
                    dotRefs.current[idx] = el
                  }}
                  id={`${baseId}-tab-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`${baseId}-panel-${idx}`}
                  tabIndex={selected ? 0 : -1}
                  aria-label={`Card ${idx + 1} of ${total}`}
                  className={`stack-dot ${selected ? 'is-active' : ''}`}
                  onClick={() => setActiveIdx(idx)}
                  onKeyDown={(e) => handleDotKeyDown(e, idx)}
                />
              )
            })}
          </div>

          <button
            type="button"
            className="stack-nav-btn"
            aria-label="Next card"
            onClick={goNext}
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
