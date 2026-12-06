/**
 * Validates URLs before rendering them in anchor hrefs or media tags.
 * Allows http(s) URLs cleanly, and optionally permits safe root-relative paths.
 */
export function isSafeExternalUrl(url?: string | null, allowRelative = false): boolean {
  if (!url) return false
  const trimmed = url.trim()
  if (!trimmed || /[\u0000-\u001F\u007F\s]/.test(trimmed)) return false

  if (trimmed.startsWith('/')) {
    if (!allowRelative || trimmed.startsWith('//') || trimmed.includes('\\')) {
      return false
    }
    return true
  }

  try {
    const parsed = new URL(trimmed)
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname)
  } catch {
    return false
  }
}

const TRANSFORM_PREFIX_RE = /^(?:[a-z]{1,3}_[^/]+)(?:,[a-z]{1,3}_[^/]+)*$/

/**
 * Rewrites eligible public Cloudinary image URLs for responsive delivery (f_auto, q_auto, w_N, c_limit)
 * while preserving static public asset paths (/images/...) and external HTTPS URLs.
 */
export function assetUrl(path?: string | null, width?: number): string {
  if (!path) return ''
  const trimmed = path.trim()
  if (!trimmed || trimmed.includes('/api/public/uploads') || !isSafeExternalUrl(trimmed, true)) {
    return ''
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed)
      if (
        parsed.hostname === 'res.cloudinary.com' &&
        parsed.pathname.includes('/image/upload/')
      ) {
        const marker = '/image/upload/'
        const idx = parsed.pathname.indexOf(marker)
        const afterMarker = parsed.pathname.slice(idx + marker.length)
        const firstSegment = afterMarker.split('/')[0] || ''

        const alreadyTransformed =
          firstSegment.includes('f_auto') ||
          firstSegment.includes('q_auto') ||
          TRANSFORM_PREFIX_RE.test(firstSegment)

        if (!alreadyTransformed) {
          const transform = `f_auto,q_auto${width ? `,w_${width},c_limit` : ',w_1200,c_limit'}`
          parsed.pathname =
            parsed.pathname.slice(0, idx + marker.length) +
            transform +
            '/' +
            afterMarker
          return parsed.toString()
        }
      }
    } catch {
      return trimmed
    }
  }

  return trimmed
}

/**
 * Parses YYYY-MM-DD (or ISO timestamps) in UTC so negative client timezones
 * never shift a date back to the previous month.
 */
export function formatMonthYear(dateStr?: string | null): string {
  if (!dateStr) return ''
  const isoDateMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim())
  if (isoDateMatch) {
    const year = Number(isoDateMatch[1])
    const month = Number(isoDateMatch[2]) - 1
    const day = Number(isoDateMatch[3])
    const utcDate = new Date(Date.UTC(year, month, day))
    return utcDate.toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    })
  }
  const parsed = new Date(dateStr)
  if (Number.isNaN(parsed.getTime())) {
    return dateStr
  }
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export type ParsedVideoEmbed =
  | { kind: 'iframe'; embedUrl: string; posterUrl?: string }
  | { kind: 'video'; streamUrl: string; posterUrl?: string }
  | { kind: 'external'; href: string }

export function parseVideoEmbed(rawUrl?: string | null): ParsedVideoEmbed | null {
  if (!isSafeExternalUrl(rawUrl)) return null
  const trimmed = rawUrl!.trim()
  try {
    const parsed = new URL(trimmed)
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase()

    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0]
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return {
          kind: 'iframe',
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=1`,
          posterUrl: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
        }
      }
    }

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      let id = parsed.searchParams.get('v') || ''
      if (!id && parsed.pathname.startsWith('/shorts/')) {
        id = parsed.pathname.slice('/shorts/'.length).split('/')[0]
      }
      if (!id && parsed.pathname.startsWith('/embed/')) {
        id = parsed.pathname.slice('/embed/'.length).split('/')[0]
      }
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return {
          kind: 'iframe',
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=1`,
          posterUrl: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
        }
      }
    }

    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const segments = parsed.pathname.split('/').filter(Boolean)
      const id = segments[segments.length - 1]
      if (/^\d{5,15}$/.test(id)) {
        return {
          kind: 'iframe',
          embedUrl: `https://player.vimeo.com/video/${id}?autoplay=1`,
        }
      }
    }

    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname) || parsed.pathname.includes('/video/upload/')) {
      return { kind: 'video', streamUrl: trimmed }
    }

    return { kind: 'external', href: trimmed }
  } catch {
    return null
  }
}
