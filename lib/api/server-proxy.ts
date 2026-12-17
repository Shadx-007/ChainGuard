export function getFastApiBaseUrl(): string | null {
  // Prefer Vercel Service Binding (API_SERVICE_URL) injected at runtime;
  // fall back to FASTAPI_BASE_URL for standalone local/Docker runs.
  const raw =
    process.env.API_SERVICE_URL?.trim() ||
    process.env.FASTAPI_BASE_URL?.trim() ||
    ''
  return raw ? raw.replace(/\/+$/, '') : null
}

export function buildFastApiUrl(pathname: string): URL | null {
  const base = getFastApiBaseUrl()
  if (!base) return null
  try {
    const normalizedBase = base.endsWith('/') ? base : `${base}/`
    const cleanPath = pathname.replace(/^\/+/, '')
    const url = new URL(cleanPath, normalizedBase)
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
      return null
    }
    return url
  } catch {
    return null
  }
}

export function buildFastApiHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    accept: 'application/json',
    ...(extra ?? {}),
  }
  const token = process.env.FASTAPI_BEARER_TOKEN?.trim()
  if (token) {
    headers.authorization = `Bearer ${token}`
  }
  return headers
}