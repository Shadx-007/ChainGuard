import { NextResponse } from 'next/server'
import { buildFastApiHeaders, buildFastApiUrl } from '@/lib/api/server-proxy'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const endpoint = buildFastApiUrl(`/api/v1/transactions${url.search}`)
  if (endpoint) {
    try {
      const res = await fetch(endpoint, {
        headers: buildFastApiHeaders(),
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      })
      if (res.ok) {
        return NextResponse.json(await res.json(), { headers: { 'Cache-Control': 'no-store' } })
      }
    } catch {
      // Fall through to unavailable
    }
  }
  return NextResponse.json(
    { source: 'unavailable', total: 0, page: 1, pageSize: 25, records: [] },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}