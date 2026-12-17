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