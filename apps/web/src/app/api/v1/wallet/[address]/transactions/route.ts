import { NextResponse } from 'next/server'
import { buildFastApiHeaders } from '@/lib/api/server-proxy'

export const runtime = 'nodejs'

export async function GET(
  request: Request,
  context: { params: Promise<{ address: string }> },
) {
  const { address } = await context.params
  const url = new URL(request.url)
  const baseUrl = process.env.FASTAPI_BASE_URL
  if (baseUrl) {
    try {
      const endpoint = new URL(`${baseUrl.replace(/\/+$/, '')}/api/v1/wallet/${encodeURIComponent(address)}/transactions${url.search}`)
      const res = await fetch(endpoint, {
        headers: buildFastApiHeaders(),
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      })
      if (res.ok) {
        return NextResponse.json(await res.json(), { headers: { 'Cache-Control': 'no-store' } })
      }
    } catch {
      // Fall through
    }
  }
  return NextResponse.json(
    { source: 'unavailable', total: 0, page: 1, pageSize: 25, records: [] },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}