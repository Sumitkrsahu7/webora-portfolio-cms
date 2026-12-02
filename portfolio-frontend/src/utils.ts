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

/**
 * Resolves stored asset/document URLs against the configured backend origin when relative,
 * while preserving external http(s) URLs verbatim.
 */
export function resolveBackendUrl(path: string | null | undefined, apiOrigin: string): string {
  if (!path) return ''
  const trimmed = path.trim()
  if (!trimmed || trimmed.startsWith('//')) return ''
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed
  }
  const normalizedOrigin = apiOrigin.replace(/\/+$/, '')
  return `${normalizedOrigin}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`
}

export interface ParsedApiError {
  message: string
  fieldErrors: Record<string, string>
  retryAfterSeconds?: number
}

/**
 * Extracts message and field-level validation errors from Spring Boot GlobalExceptionHandler payloads.
 */
export function parseApiErrorPayload(
  status: number,
  errorData: unknown,
  fallbackMessage: string,
  retryAfterHeader?: string | null,
): ParsedApiError {
  const fieldErrors: Record<string, string> = {}
  let message = fallbackMessage

  if (errorData && typeof errorData === 'object') {
    const record = errorData as Record<string, unknown>
    const rawErrors =
      record.errors && typeof record.errors === 'object'
        ? (record.errors as Record<string, unknown>)
        : record.fieldErrors && typeof record.fieldErrors === 'object'
          ? (record.fieldErrors as Record<string, unknown>)
          : null

    if (rawErrors) {
      for (const [key, val] of Object.entries(rawErrors)) {
        if (typeof val === 'string' && val.trim()) {
          fieldErrors[key] = val.trim()
        }
      }
    }

    if (typeof record.message === 'string' && record.message.trim()) {
      message = record.message.trim()
    } else if (typeof record.detail === 'string' && record.detail.trim()) {
      message = record.detail.trim()
    } else {
      const firstFieldMsg = Object.values(fieldErrors)[0]
      if (firstFieldMsg) {
        message = firstFieldMsg
      }
    }
  }

  let retryAfterSeconds: number | undefined
  if (retryAfterHeader) {
    const parsedRetry = Number.parseInt(retryAfterHeader.trim(), 10)
    if (Number.isFinite(parsedRetry) && parsedRetry > 0) {
      retryAfterSeconds = parsedRetry
    }
  }

  if (status === 429 && message === fallbackMessage) {
    message = retryAfterSeconds
      ? `Too many requests. Please wait ${retryAfterSeconds} seconds and try again.`
      : 'Too many requests submitted recently. Please wait a few minutes and try again.'
  }

  return { message, fieldErrors, retryAfterSeconds }
}

export const INQUIRY_LIMITS = {
  nameMax: 160,
  emailMax: 255,
  subjectMax: 255,
  messageMax: 10000,
  phoneMax: 40,
  phonePattern: /^[+0-9()\s-]{6,32}$/,
  companyNameMax: 160,
  projectCategoryMax: 120,
  selectedPackageMax: 160,
  projectRequirementsMax: 10000,
  websiteOrReferenceUrlMax: 1024,
} as const

export interface QuoteValidationInput {
  name: string
  email: string
  phone: string
  companyName: string
  projectCategory: string
  selectedPackage: string
  websiteOrReferenceUrl: string
  projectRequirements: string
}

export function validateQuoteForm(form: QuoteValidationInput): Record<string, string> {
  const errors: Record<string, string> = {}
  const name = form.name.trim()
  const email = form.email.trim()
  const phone = form.phone.trim()
  const companyName = form.companyName.trim()
  const selectedPackage = form.selectedPackage.trim()
  const website = form.websiteOrReferenceUrl.trim()
  const reqs = form.projectRequirements.trim()

  if (!name) {
    errors.name = 'Please enter your name.'
  } else if (name.length > INQUIRY_LIMITS.nameMax) {
    errors.name = `Name cannot exceed ${INQUIRY_LIMITS.nameMax} characters.`
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Please enter a valid email address.'
  } else if (email.length > INQUIRY_LIMITS.emailMax) {
    errors.email = `Email cannot exceed ${INQUIRY_LIMITS.emailMax} characters.`
  }

  if (phone) {
    if (phone.length > INQUIRY_LIMITS.phoneMax || !INQUIRY_LIMITS.phonePattern.test(phone)) {
      errors.phone = 'Enter a valid phone number (6-32 digits/symbols).'
    }
  }

  if (companyName.length > INQUIRY_LIMITS.companyNameMax) {
    errors.companyName = `Company name cannot exceed ${INQUIRY_LIMITS.companyNameMax} characters.`
  }

  if (selectedPackage.length > INQUIRY_LIMITS.selectedPackageMax) {
    errors.selectedPackage = `Selected package cannot exceed ${INQUIRY_LIMITS.selectedPackageMax} characters.`
  }

  if (website) {
    if (website.length > INQUIRY_LIMITS.websiteOrReferenceUrlMax) {
      errors.websiteOrReferenceUrl = `Reference URL cannot exceed ${INQUIRY_LIMITS.websiteOrReferenceUrlMax} characters.`
    } else if (!isSafeExternalUrl(website, true)) {
      errors.websiteOrReferenceUrl = 'Reference URL must start with http:// or https://.'
    }
  }

  if (!reqs) {
    errors.projectRequirements = 'Please describe your project goals, pages, or key features.'
  } else if (reqs.length > INQUIRY_LIMITS.projectRequirementsMax) {
    errors.projectRequirements = `Project requirements cannot exceed ${INQUIRY_LIMITS.projectRequirementsMax} characters.`
  }

  return errors
}

export function buildQuoteSubject(selectedPackage?: string, projectCategory?: string): string {
  const pkg = selectedPackage?.trim()
  const cat = projectCategory?.trim()
  const raw = pkg
    ? `Quote Request: ${pkg}`
    : cat
      ? `Quote Request: ${cat}`
      : 'Project Quote Request'
  return raw.length > INQUIRY_LIMITS.subjectMax
    ? raw.slice(0, INQUIRY_LIMITS.subjectMax)
    : raw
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

    // YouTube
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

    // Vimeo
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

    // Direct video file (.mp4 / .webm / Cloudinary video)
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname) || parsed.pathname.includes('/video/upload/')) {
      return { kind: 'video', streamUrl: trimmed }
    }

    return { kind: 'external', href: trimmed }
  } catch {
    return null
  }
}

export function buildWhatsAppUrl(rawNumber?: string | null, text?: string): string | null {
  if (!rawNumber) return null
  let digits = rawNumber.replace(/\D/g, '')
  if (!digits) return null
  if (digits.length === 10) {
    digits = `91${digits}`
  }
  if (digits.length < 8 || digits.length > 15) return null
  const base = `https://wa.me/${digits}`
  return text && text.trim()
    ? `${base}?text=${encodeURIComponent(text.trim())}`
    : base
}
