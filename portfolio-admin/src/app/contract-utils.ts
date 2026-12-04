export interface ParsedAdminError {
  message: string;
  fieldErrors: Record<string, string>;
}

export interface ProjectImageItem {
  id?: string;
  imageUrl: string;
  altText?: string | null;
  displayOrder?: number;
}

export interface DifferentiatorPillarItem {
  code: string;
  title: string;
  description: string;
}

/**
 * Extracts message and validation field errors matching Spring Boot GlobalExceptionHandler JSON:
 * { timestamp, status, error, message, errors?: Record<string, string> }.
 */
export function parseAdminErrorPayload(err: unknown, fallback: string): ParsedAdminError {
  const fieldErrors: Record<string, string> = {};
  const errObj = err && typeof err === 'object' ? (err as Record<string, unknown>) : null;
  const status = typeof errObj?.['status'] === 'number' ? errObj['status'] : undefined;
  const body =
    errObj?.['error'] && typeof errObj['error'] === 'object'
      ? (errObj['error'] as Record<string, unknown>)
      : null;

  const rawFieldMap =
    body?.['errors'] && typeof body['errors'] === 'object'
      ? (body['errors'] as Record<string, unknown>)
      : body?.['fieldErrors'] && typeof body['fieldErrors'] === 'object'
        ? (body['fieldErrors'] as Record<string, unknown>)
        : null;

  if (rawFieldMap) {
    for (const [key, val] of Object.entries(rawFieldMap)) {
      if (typeof val === 'string' && val.trim()) {
        fieldErrors[key] = val.trim();
      }
    }
  }

  if (status === 0) {
    return {
      message: 'Cannot reach the CMS backend. Check your network connection and try again.',
      fieldErrors
    };
  }

  if (status === 401) {
    const bodyMessage = typeof body?.['message'] === 'string' ? body['message'].trim() : '';
    return {
      message: bodyMessage || 'Your session expired or access was denied. Please sign in again.',
      fieldErrors
    };
  }

  if (status === 403) {
    return {
      message: 'Access denied. You do not have permission for this action.',
      fieldErrors
    };
  }

  if (status === 409) {
    const conflictMessage = typeof body?.['message'] === 'string' ? body['message'].trim() : '';
    return {
      message:
        conflictMessage ||
        'Another administrator updated this content while you were editing. Reload the latest version before saving again.',
      fieldErrors
    };
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstKey = Object.keys(fieldErrors)[0];
    const bodyMessage = typeof body?.['message'] === 'string' ? body['message'].trim() : '';
    return {
      message: bodyMessage || `${firstKey}: ${fieldErrors[firstKey]}`,
      fieldErrors
    };
  }

  const bodyMessage =
    typeof body?.['message'] === 'string' && body['message'].trim()
      ? body['message'].trim()
      : typeof body?.['detail'] === 'string' && body['detail'].trim()
        ? body['detail'].trim()
        : '';

  if (status !== undefined && status >= 500) {
    return {
      message: bodyMessage || fallback,
      fieldErrors
    };
  }

  if (bodyMessage) {
    return { message: bodyMessage, fieldErrors };
  }

  const errMsg = typeof errObj?.['message'] === 'string' ? errObj['message'].trim() : '';
  return {
    message: errMsg && !errMsg.startsWith('Http failure response') ? errMsg : fallback,
    fieldErrors
  };
}

/**
 * Splits a comma-separated Experience technologies string (or legacy array) into deduplicated tokens.
 */
export function parseTechnologiesList(raw?: string | string[] | null): string[] {
  if (!raw) return [];
  const rawTokens = Array.isArray(raw) ? raw : String(raw).split(',');
  const result: string[] = [];
  const seen = new Set<string>();

  for (const token of rawTokens) {
    if (typeof token !== 'string') continue;
    const trimmed = token.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

/**
 * Normalizes comma-separated text or token arrays into a backend-compatible comma-separated string.
 */
export function formatTechnologiesCsv(input?: string | string[] | null): string | null {
  const tokens = parseTechnologiesList(input);
  return tokens.length > 0 ? tokens.join(', ') : null;
}

/**
 * Normalizes project gallery entries to match List<ProjectImageRequest> (@Size(max = 10)).
 */
export function normalizeProjectGallery(
  images?: ProjectImageItem[] | null
): Array<{ imageUrl: string; altText: string | null; displayOrder: number }> {
  if (!Array.isArray(images) || images.length === 0) {
    return [];
  }

  const normalized: Array<{ imageUrl: string; altText: string | null; displayOrder: number }> = [];
  const seenUrls = new Set<string>();

  for (const item of images) {
    if (!item || typeof item.imageUrl !== 'string') continue;
    const url = item.imageUrl.trim();
    if (!url || seenUrls.has(url)) continue;
    seenUrls.add(url);

    const alt = typeof item.altText === 'string' && item.altText.trim()
      ? item.altText.trim().slice(0, 200)
      : null;

    normalized.push({
      imageUrl: url,
      altText: alt,
      displayOrder: normalized.length
    });

    if (normalized.length >= 10) {
      break;
    }
  }

  return normalized;
}

/**
 * Parses SiteProfile.differentiatorsJson into 4 editable pillar rows.
 */
export function parseDifferentiatorsJson(raw?: string | null): DifferentiatorPillarItem[] {
  const defaults: DifferentiatorPillarItem[] = [
    { code: '01', title: '', description: '' },
    { code: '02', title: '', description: '' },
    { code: '03', title: '', description: '' },
    { code: '04', title: '', description: '' }
  ];
  if (!raw || !raw.trim()) return defaults;

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return defaults;

    for (let i = 0; i < 4; i++) {
      const entry = parsed[i];
      if (entry && typeof entry === 'object') {
        defaults[i] = {
          code: typeof entry.code === 'string' && entry.code.trim()
            ? entry.code.trim()
            : String(i + 1).padStart(2, '0'),
          title: typeof entry.title === 'string' ? entry.title : '',
          description: typeof entry.description === 'string' ? entry.description : ''
        };
      }
    }
  } catch {
    // Return empty editable slots if malformed JSON was previously saved
  }
  return defaults;
}

export function serializeDifferentiatorsJson(items: DifferentiatorPillarItem[]): string | null {
  const cleaned = items
    .map((item, idx) => ({
      code: item.code?.trim() || String(idx + 1).padStart(2, '0'),
      title: item.title?.trim() || '',
      description: item.description?.trim() || ''
    }))
    .filter(item => item.title.length > 0 || item.description.length > 0);

  return cleaned.length > 0 ? JSON.stringify(cleaned) : null;
}

export function isSafeAdminUrl(url?: string | null, allowRelative = false): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || /[\u0000-\u001F\u007F\s]/.test(trimmed)) return false;

  if (trimmed.startsWith('/')) {
    if (!allowRelative || trimmed.startsWith('//') || trimmed.includes('\\')) {
      return false;
    }
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function resolveAdminAssetUrl(url: string | null | undefined, apiOrigin: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!isSafeAdminUrl(trimmed, true)) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const normalizedOrigin = apiOrigin.replace(/\/+$/, '');
  return `${normalizedOrigin}${trimmed}`;
}

export function utf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}
