import { useEffect, useState } from 'react'

export type ScreenOrientation = 'portrait' | 'landscape'
export type DeviceViewportClass = 'mobile' | 'tablet' | 'desktop'

export interface ViewportState {
  width: number
  height: number
  orientation: ScreenOrientation
  deviceClass: DeviceViewportClass
  isShortViewport: boolean
}

const SSR_VIEWPORT_STATE: ViewportState = {
  width: 1280,
  height: 800,
  orientation: 'landscape',
  deviceClass: 'desktop',
  isShortViewport: false,
}

function readViewportState(): ViewportState {
  if (typeof window === 'undefined') {
    return SSR_VIEWPORT_STATE
  }

  const width = window.innerWidth
  const height = window.innerHeight
  const orientation: ScreenOrientation = width >= height ? 'landscape' : 'portrait'
  const deviceClass: DeviceViewportClass =
    width < 768 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop'
  const isShortViewport = height <= 560

  return { width, height, orientation, deviceClass, isShortViewport }
}

/**
 * Tracks viewport dimensions, orientation (portrait/landscape), and device class,
 * syncing `data-orientation` and `data-viewport` onto `<html>` for adaptive styling.
 */
export function useViewportOrientation(): ViewportState {
  const [state, setState] = useState<ViewportState>(SSR_VIEWPORT_STATE)

  useEffect(() => {
    let rafId = 0

    const sync = () => {
      const next = readViewportState()
      document.documentElement.dataset.orientation = next.orientation
      document.documentElement.dataset.viewport = next.deviceClass
      document.documentElement.dataset.shortViewport = next.isShortViewport ? 'true' : 'false'

      setState((prev) =>
        prev.width === next.width &&
        prev.height === next.height &&
        prev.orientation === next.orientation &&
        prev.deviceClass === next.deviceClass &&
        prev.isShortViewport === next.isShortViewport
          ? prev
          : next,
      )
    }

    const onResize = () => {
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(sync)
    }

    sync()
    window.addEventListener('resize', onResize, { passive: true })
    window.addEventListener('orientationchange', onResize, { passive: true })

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('orientationchange', onResize)
    }
  }, [])

  return state
}
