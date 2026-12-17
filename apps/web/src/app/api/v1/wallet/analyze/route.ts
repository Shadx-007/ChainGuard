import { NextResponse } from 'next/server'
import { lookupFortaAddress } from '@/lib/data/forta-datasets'
import type { WalletAnalysisResponse } from '@/types/api'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.', code: 'SERVER_ERROR' }, { status: 400 })
  }

  const rawAddress =
    typeof payload === 'object' && payload !== null && 'address' in payload
      ? (payload as { address?: unknown }).address
      : undefined

  if (typeof rawAddress !== 'string' || !/^0x[a-fA-F0-9]{40}$/.test(rawAddress.trim())) {
    return NextResponse.json(
      { error: 'Enter a valid 42-character Ethereum address beginning with 0x.', code: 'INVALID_ADDRESS' },
      { status: 400 },
    )
  }

  const address = rawAddress.trim()
  const baseUrl = process.env.FASTAPI_BASE_URL
  const bearerToken = process.env.FASTAPI_BEARER_TOKEN

  if (baseUrl) {
    try {
      const endpoint = new URL(`${baseUrl.replace(/\/+$/, '')}/api/v1/wallet/analyze`)
      const headers: Record<string, string> = {
        'content-type': 'application/json',
        accept: 'application/json',
      }
      if (bearerToken) headers.authorization = `Bearer ${bearerToken}`

      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({ address }),
        cache: 'no-store',
        signal: AbortSignal.timeout(15000),
      })

      if (upstream.ok) {
        const result = await upstream.json()
        return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } })
      }

      if (upstream.status === 429) {
        return NextResponse.json(
          { error: 'Upstream analysis API rate limit exceeded.', code: 'RATE_LIMITED' },
          { status: 429 },
        )
      }
    } catch {
      // Fall through to honest historical dataset lookup
    }
  }

  // Historical dataset check against bundled Forta/Etherscan registries
  let historicalMatch = null
  try {
    historicalMatch = lookupFortaAddress(address)
  } catch {
    historicalMatch = null
  }

  const now = new Date().toISOString()

  if (historicalMatch) {
    const response: WalletAnalysisResponse = {
      address,
      network: 'Ethereum Mainnet',
      source: 'historical-dataset',
      outcome: 'phishing-associated',
      riskCategory: 'High Risk Signal',
      predictedProbability: null,
      decisionThreshold: null,
      modelVersion: 'Not run (FastAPI ML service offline)',
      analysisTimestamp: now,
      dataCoverage: 'Matched in historical Forta/Etherscan label registry; live tx history unavailable',
      summary: {
        firstObserved: null,
        lastObserved: null,
        totalTransactions: null,
        incomingTransactions: null,
        outgoingTransactions: null,
        uniqueSenders: null,
        uniqueReceivers: null,
        totalIncomingEth: null,
        totalOutgoingEth: null,
        avgTransferDelayHours: null,
        transactionFrequencyPerDay: null,
      },
      historicalLabel: historicalMatch,
      features: [],
      explanations: [
        `Historical registry match: Found in ${historicalMatch.sourceDataset} with tag "${historicalMatch.tag ?? 'N/A'}" and label "${historicalMatch.label}".`,
        'On-chain transaction features and ML risk probability are intentionally omitted because the FastAPI + Etherscan V2 pipeline is not connected.',
      ],
      caveat:
        'Verified historical label match only. Live Ethereum transactions and ML feature contributions require the FastAPI backend.',
      activitySeries: [],
      largestTransfers: [],
    }
    return NextResponse.json(response, { headers: { 'Cache-Control': 'no-store' } })
  }

  const insufficient: WalletAnalysisResponse = {
    address,
    network: 'Ethereum Mainnet',
    source: 'unavailable',
    outcome: 'insufficient-data',
    riskCategory: 'Inconclusive',
    predictedProbability: null,
    decisionThreshold: null,
    modelVersion: 'Not configured',
    analysisTimestamp: now,
    dataCoverage: 'No match in local Forta registry; FastAPI & Etherscan V2 unavailable',
    summary: {
      firstObserved: null,
      lastObserved: null,
      totalTransactions: null,
      incomingTransactions: null,
      outgoingTransactions: null,
      uniqueSenders: null,
      uniqueReceivers: null,
      totalIncomingEth: null,
      totalOutgoingEth: null,
      avgTransferDelayHours: null,
      transactionFrequencyPerDay: null,
    },
    historicalLabel: null,
    features: [],
    explanations: [
      'Address was checked against the bundled Forta/Etherscan historical registries (15,260+ entries) and no known phishing label was found.',
      'No live transaction history or ML inference could be computed because the FastAPI backend is offline.',
    ],
    caveat:
      'Absence of a historical phishing label does not confirm safety. Connect FastAPI + Etherscan V2 for live behavioural and graph feature scoring.',
    activitySeries: [],
    largestTransfers: [],
  }

  return NextResponse.json(insufficient, { headers: { 'Cache-Control': 'no-store' } })
}