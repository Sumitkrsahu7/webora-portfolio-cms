import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useReducedMotion } from './useReducedMotion'

interface TextRevealProps {
  text: string
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span'
  className?: string
  delayMs?: number
  staggerMs?: number
  immediate?: boolean
  accentLastWords?: number
}

export function TextReveal({
  text,
  as: Tag = 'h2',
  className = '',
  delayMs = 0,
  staggerMs = 42,
  immediate = false,
  accentLastWords = 0,
}: TextRevealProps) {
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
          if (entry.isIntersecting) {
            setVisible(true)
            observer.disconnect()
            break
          }
        }
      },
      { threshold: 0.15 },
    )
    observer.observe(el)
    const fallback = window.setTimeout(() => setVisible(true), 900)
    return () => {
      observer.disconnect()
      window.clearTimeout(fallback)
    }
  }, [reduced, immediate])

  const words = text.trim().split(/\s+/).filter(Boolean)
  const accentStartIndex = accentLastWords > 0 ? Math.max(0, words.length - accentLastWords) : words.length

  if (reduced) {
    return (
      <Tag className={className}>
        {words.map((word, idx) => (
          <span key={`${word}-${idx}`} className={idx >= accentStartIndex ? 'text-accent-word' : undefined}>
            {word}
            {idx < words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </Tag>
    )
  }

  return (
    <Tag
      ref={ref as React.RefObject<never>}
      className={`text-reveal-root ${visible ? 'is-visible' : ''} ${className}`.trim()}
      aria-label={text}
    >
      {words.map((word, idx) => {
        const isAccent = idx >= accentStartIndex
        const wordStyle = {
          ['--word-delay' as string]: `${delayMs + idx * staggerMs}ms`,
        } as CSSProperties
        return (
          <span key={`${word}-${idx}`} aria-hidden="true" className="word-mask">
            <span
              className={`word-inner ${isAccent ? 'text-accent-word' : ''}`.trim()}
              style={wordStyle}
            >
              {word}
            </span>
            {idx < words.length - 1 ? '\u00A0' : ''}
          </span>
        )
      })}
    </Tag>
  )
}
