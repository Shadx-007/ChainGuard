import fs from 'node:fs'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { getFortaDatasetIndex } from '@/lib/data/forta-datasets'
import type { HealthResponse } from '@/types/api'

export const runtime = 'nodejs'

export async function GET() {
  const checkedAt = new Date().toISOString()
  let historicalDatasetAvailable = false

  try {
    const idx = getFortaDatasetIndex()
    historicalDatasetAvailable = idx.overview.totalRecords > 0
  } catch {
    historicalDatasetAvailable = false
  }

  const evalPath = path.join(process.cwd(), 'ml', 'models', 'registry', 'evaluation_report.json')
  let localModels: string[] = []
  if (fs.existsSync(evalPath)) {
    try {
      const evalJson = JSON.parse(fs.readFileSync(evalPath, 'utf8'))
      if (evalJson?.available && Array.isArray(evalJson.models)) {
        localModels = evalJson.models.filter((m: { available?: boolean }) => m.available).map((m: { modelKey: string }) => m.modelKey)
      }
    } catch {
      localModels = []
    }
  }

  const baseUrl = process.env.FASTAPI_BASE_URL
  if (!baseUrl) {
    const body: HealthResponse = {
      status: 'offline',
      service: 'ChainGuard Local Registry + Proxy',
      version: '1.0.0',
      backendConnected: false,
      databaseConnected: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)),
      ethereumProviderConnected: false,
      mlModelLoaded: localModels.length > 0,
      loadedModels: localModels,
      historicalDatasetAvailable,
      checkedAt,
      message: 'FASTAPI_BASE_URL is not configured. Trained ML evaluation artifacts and Forta/HuggingFace datasets are active locally.',
    }
    return NextResponse.json(body, { headers: { 'Cache-Control': 'no-store' } })
  }

  try {
    const endpoint = new URL(`${baseUrl.replace(/\/+$/, '')}/api/v1/health`)
    const headers: Record<string, string> = { accept: 'application/json' }
    if (process.env.FASTAPI_BEARER_TOKEN) {
      headers.authorization = `Bearer ${process.env.FASTAPI_BEARER_TOKEN}`
    }
    const res = await fetch(endpoint, {
      headers,
      cache: 'no-store',
      signal: AbortSignal.timeout(7000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as Partial<HealthResponse>
    return NextResponse.json(
      {
        status: data.status ?? 'online',
        service: data.service ?? 'ChainGuard FastAPI',
        version: data.version ?? '1.0.0',
        backendConnected: true,
        databaseConnected: Boolean(data.databaseConnected),
        ethereumProviderConnected: Boolean(data.ethereumProviderConnected),
        mlModelLoaded: Boolean(data.mlModelLoaded) || localModels.length > 0,
        loadedModels: Array.isArray(data.loadedModels) && data.loadedModels.length > 0 ? data.loadedModels : localModels,
        historicalDatasetAvailable,
        checkedAt,
        message: data.message,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch {
    return NextResponse.json(
      {
        status: 'offline',
        service: 'ChainGuard Local Registry + Proxy',
        version: '1.0.0',
        backendConnected: false,
        databaseConnected: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)),
        ethereumProviderConnected: false,
        mlModelLoaded: localModels.length > 0,
        loadedModels: localModels,
        historicalDatasetAvailable,
        checkedAt,
        message: 'FastAPI unreachable; serving trained local registry artifacts and historical datasets.',
      },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  }
}