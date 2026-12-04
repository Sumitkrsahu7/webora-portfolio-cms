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

interface Tilt3DProps {
  children: ReactNode
  maxTilt?: number
  perspective?: number
  scale?: number
  className?: string
  style?: CSSProperties
}

/**
 * Interactive 3D perspective container with pointer-driven tilt and specular glare.
 * Automatically disables pointer tilt on coarse/touch screens and reduced-motion setups.
 */
export function Tilt3D({
  children,
  maxTilt = 7,
  perspective = 1000,
  scale = 1.015,
  className = '',
  style,
}: Tilt3DProps) {
  const reduced = useReducedMotion()
  const ref = useRef<HTMLDivElement | null>(null)

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reduced || !isFinePointer() || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    if (!rect.width || !rect.height) return

    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    const rotateY = (px - 0.5) * (maxTilt * 2)
    const rotateX = (0.5 - py) * (maxTilt * 2)

    ref.current.style.setProperty('--rx', `${rotateX.toFixed(2)}deg`)
    ref.current.style.setProperty('--ry', `${rotateY.toFixed(2)}deg`)
    ref.current.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`)
    ref.current.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`)
    ref.current.style.setProperty('--tilt-scale', `${scale}`)
    ref.current.style.setProperty('--tilt-perspective', `${perspective}px`)
  }

  function handlePointerLeave() {
    if (!ref.current) return
    ref.current.style.setProperty('--rx', '0deg')
    ref.current.style.setProperty('--ry', '0deg')
    ref.current.style.setProperty('--tilt-scale', '1')
  }

  return (
    <div
      ref={ref}
      className={`tilt3d-surface ${className}`.trim()}
      style={style}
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
  enable3D?: boolean
  maxTilt?: number
}

export function SpotlightCard({
  children,
  as: Tag = 'article',
  className = '',
  style,
  enable3D = true,
  maxTilt = 5.5,
}: SpotlightCardProps) {
  const reduced = useReducedMotion()
  const ref = useRef<HTMLElement | null>(null)

  function handlePointerMove(e: React.PointerEvent<HTMLElement>) {
    if (reduced || !isFinePointer() || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    if (!rect.width || !rect.height) return

    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    ref.current.style.setProperty('--mx', `${x.toFixed(0)}px`)
    ref.current.style.setProperty('--my', `${y.toFixed(0)}px`)

    if (enable3D) {
      const px = x / rect.width
      const py = y / rect.height
      const rotateY = (px - 0.5) * (maxTilt * 2)
      const rotateX = (0.5 - py) * (maxTilt * 2)
      ref.current.style.setProperty('--rx', `${rotateX.toFixed(2)}deg`)
      ref.current.style.setProperty('--ry', `${rotateY.toFixed(2)}deg`)
    }
  }

  function handlePointerLeave() {
    if (!ref.current || !enable3D) return
    ref.current.style.setProperty('--rx', '0deg')
    ref.current.style.setProperty('--ry', '0deg')
  }

  return (
    <Tag
      ref={ref}
      className={`spotlight-surface ${enable3D ? 'card-3d-interactive' : ''} ${className}`.trim()}
      style={style}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {children}
    </Tag>
  )
}
