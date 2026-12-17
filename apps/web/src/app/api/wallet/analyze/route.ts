import { NextResponse } from 'next/server'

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

  const baseUrl = process.env.FASTAPI_BASE_URL
  const bearerToken = process.env.FASTAPI_BEARER_TOKEN

  if (!baseUrl || !bearerToken) {
    return NextResponse.json({ error: 'Analysis service is not configured.' }, { status: 503 })
  }

  let endpoint: URL
  try {
    endpoint = new URL(`${baseUrl.replace(/\/+$/, '')}/api/v1/wallet/analyze`)
    if (!['http:', 'https:'].includes(endpoint.protocol) || endpoint.username || endpoint.password) {
      throw new Error('Invalid API URL')
    }
  } catch {
    return NextResponse.json({ error: 'Analysis service configuration is invalid.' }, { status: 503 })
  }

  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${bearerToken}`,
        'content-type': 'application/json',
        accept: 'application/json',
      },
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
