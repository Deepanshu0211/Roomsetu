const SAFE_RELATIVE_PATH = /^\/(?!\/)[a-zA-Z0-9._\-/]+(?:\?[a-zA-Z0-9._\-=&%]*)?$/
const BLOCKED_SCHEMES = /^\s*(javascript|data|vbscript|file|blob|about):/i

export interface ImageUrlOptions {
  allowRelative?: boolean
  allowedDomains?: string[]
  allowHttp?: boolean
}

function isHostAllowed(hostname: string, allowedDomains: string[]): boolean {
  const host = hostname.toLowerCase()
  return allowedDomains.some(domain => {
    const d = domain.toLowerCase()
    return host === d || host.endsWith('.' + d)
  })
}

export function isValidImageUrl(
  rawUrl: string | null | undefined,
  options: ImageUrlOptions = {},
): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false
  const url = rawUrl.trim()
  if (!url || url.length > 1000) return false
  if (/[\u0000-\u001F\u007F]/.test(url)) return false
  if (BLOCKED_SCHEMES.test(url)) return false

  const { allowRelative = true, allowedDomains, allowHttp = true } = options

  if (url.startsWith('/')) {
    if (!allowRelative || url.startsWith('//') || url.includes('..')) return false
    return SAFE_RELATIVE_PATH.test(url)
  }

  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }

  if (parsed.username || parsed.password) return false
  if (parsed.protocol === 'https:') {
    // Allowed
  } else if (allowHttp && parsed.protocol === 'http:') {
    // Allowed when explicitly permitted
  } else {
    return false
  }

  if (allowedDomains && allowedDomains.length > 0 && !isHostAllowed(parsed.hostname, allowedDomains)) {
    return false
  }

  return true
}

export function getSafeImageUrl(
  rawUrl: string | null | undefined,
  fallback: string,
  options: ImageUrlOptions = {},
): string {
  return isValidImageUrl(rawUrl, options) ? rawUrl!.trim() : fallback
}
