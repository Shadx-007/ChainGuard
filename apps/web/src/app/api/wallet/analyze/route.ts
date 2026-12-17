import { NextResponse } from 'next/server'
import { buildFastApiHeaders, buildFastApiUrl } from '@/lib/api/server-proxy'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  let payload: unknown

  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const address =
    typeof payload === 'object' && payload !== null && 'address' in payload
      ? (payload as { address?: unknown }).address
      : undefined

  if (typeof address !== 'string' || !/^0x[a-fA-F0-9]{40}$/.test(address.trim())) {
    return NextResponse.json({ error: 'A valid Ethereum address is required.' }, { status: 400 })
  }

  const endpoint = buildFastApiUrl('/api/v1/wallet/analyze')
  if (!endpoint) {
    return NextResponse.json({ error: 'Analysis service is not configured.' }, { status: 503 })
  }

  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: buildFastApiHeaders({ 'content-type': 'application/json' }),
      body: JSON.stringify({ address: address.trim() }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    })

    if (!upstream.ok) {
      return NextResponse.json(
        { error: 'The analysis service could not complete the request.' },
        { status: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502 },
      )
    }

    const contentType = upstream.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) {
      return NextResponse.json({ error: 'The analysis service returned an invalid response.' }, { status: 502 })
    }

    const result: unknown = await upstream.json()
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'The analysis service is unavailable.' }, { status: 502 })
  }
}