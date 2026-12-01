import { useRef, type CSSProperties, type ElementType, type ReactNode } from 'react'
import { isFinePointer, useReducedMotion } from './useReducedMotion'

interface MagneticProps {
  children: ReactNode
  strength?: number
  className?: string
}

export function Magnetic({ children, strength = 0.2, className = '' }: MagneticProps) {
  const reduced = useReducedMotion()
  const ref = useRef<HTMLDivElement | null>(null)

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reduced || !isFinePointer() || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength
    ref.current.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`
  }

  function handlePointerLeave() {
    if (!ref.current) return
    ref.current.style.transform = 'translate3d(0, 0, 0)'
  }

  return (
    <div
      ref={ref}
      className={`magnetic-wrap ${className}`.trim()}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {children}
    </div>
  )
}

interface SpotlightCardProps {
  children: ReactNode
  as?: ElementType
  className?: string
  style?: CSSProperties
}

export function SpotlightCard({
  children,
  as: Tag = 'article',
  className = '',
  style,
}: SpotlightCardProps) {
  const reduced = useReducedMotion()
  const ref = useRef<HTMLElement | null>(null)

  function handlePointerMove(e: React.PointerEvent<HTMLElement>) {
    if (reduced || !isFinePointer() || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    ref.current.style.setProperty('--mx', `${x.toFixed(0)}px`)
    ref.current.style.setProperty('--my', `${y.toFixed(0)}px`)
  }

  return (
    <Tag
      ref={ref}
      className={`spotlight-surface ${className}`.trim()}
      style={style}
      onPointerMove={handlePointerMove}
    >
      {children}
    </Tag>
  )
}
