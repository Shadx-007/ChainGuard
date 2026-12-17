import fs from 'node:fs'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { EMPTY_MODEL_TEMPLATES } from '@/lib/data/demo-samples'
import { buildFastApiHeaders } from '@/lib/api/server-proxy'
import type { ModelsEvaluationResponse } from '@/types/api'

export const runtime = 'nodejs'

export async function GET() {
  const baseUrl = process.env.FASTAPI_BASE_URL
  if (baseUrl) {
    try {
      const endpoint = new URL(`${baseUrl.replace(/\/+$/, '')}/api/v1/models/metrics`)
      const res = await fetch(endpoint, {
        headers: buildFastApiHeaders(),
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      })
      if (res.ok) {
        const json = await res.json()
        return NextResponse.json(json, { headers: { 'Cache-Control': 'no-store' } })
      }
    } catch {
      // Fall through to local trained evaluation artifact
    }
  }

  try {
    const reportPath = path.join(process.cwd(), 'ml', 'models', 'registry', 'evaluation_report.json')
    if (fs.existsSync(reportPath)) {
      const parsed = JSON.parse(fs.readFileSync(reportPath, 'utf8')) as ModelsEvaluationResponse
      return NextResponse.json(parsed, { headers: { 'Cache-Control': 'no-store' } })
    }
  } catch {
    // Fall through to empty template
  }

  const payload: ModelsEvaluationResponse = {
    source: 'unavailable',
    available: false,
    models: EMPTY_MODEL_TEMPLATES,
    note: 'MODEL RESULTS NOT YET AVAILABLE. Run ml/scripts/train_all.py or connect FastAPI.',
  }
  return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } })
}