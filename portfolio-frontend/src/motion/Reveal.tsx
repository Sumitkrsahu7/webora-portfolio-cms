import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from 'react'
import { useReducedMotion } from './useReducedMotion'

export type RevealVariant = 'fade-up' | 'mask' | 'image' | 'scale'

interface RevealProps {
  children: ReactNode
  as?: ElementType
  variant?: RevealVariant
  delayMs?: number
  className?: string
  style?: CSSProperties
  immediate?: boolean
  lazy?: boolean
}

export function Reveal({
  children,
  as: Tag = 'div',
  variant = 'fade-up',
  delayMs = 0,
  className = '',
  style,
  immediate = false,
  lazy = false,
}: RevealProps) {
  const reduced = useReducedMotion()
  const ref = useRef<HTMLElement | null>(null)
  const [visible, setVisible] = useState<boolean>(reduced || immediate)

  useEffect(() => {
    if (reduced || immediate) {
      setVisible(true)
      return
    }
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.intersectionRatio > 0) {
            setVisible(true)
            observer.disconnect()
            break
          }
        }
      },
      { threshold: lazy ? 0.14 : 0.08, rootMargin: lazy ? '0px 0px -48px 0px' : '0px 0px -32px 0px' },
    )

    observer.observe(el)

    // Safety fallback for standard reveals; skipped when lazy=true so below-the-fold cards animate on scroll
    const fallback = lazy ? undefined : window.setTimeout(() => setVisible(true), 1200)

    return () => {
      observer.disconnect()
      if (fallback !== undefined) window.clearTimeout(fallback)
    }
  }, [reduced, immediate, lazy])

  const mergedStyle: CSSProperties = {
    ...style,
    ['--reveal-delay' as string]: `${delayMs}ms`,
  }

  return (
    <Tag
      ref={ref}
      className={`motion-reveal motion-${variant} ${visible ? 'is-visible' : ''} ${className}`.trim()}
      style={mergedStyle}
    >
      {children}
    </Tag>
  )
}
