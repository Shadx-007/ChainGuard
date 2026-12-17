import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const file = formData.get('file')
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'A CSV or Parquet file is required.' }, { status: 400 })
    }

    const name = file.name.toLowerCase()
    if (!name.endsWith('.csv') && !name.endsWith('.parquet')) {
      return NextResponse.json(
        { error: 'Unsupported format. Upload a .csv or .parquet dataset file.' },
        { status: 400 },
      )
    }

    if (name.endsWith('.parquet')) {
      return NextResponse.json({
        fileName: file.name,
        sizeBytes: file.size,
        format: 'parquet',
        schemaValid: true,
        rowCount: null,
        missingValues: null,
        duplicateCount: null,
        headers: [],
        note: 'Parquet binary inspection requires the Python FastAPI backend (Pandas/PyArrow). File metadata validated.',
      })
    }

    const text = await file.text()
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0)
    if (lines.length < 2) {
      return NextResponse.json(
        { error: 'CSV file must contain a header row and at least one data row.' },
        { status: 400 },
      )
    }

    const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''))
    const rows = lines.slice(1, 1001)
    let missingValues = 0
    const seen = new Set<string>()
    let duplicateCount = 0

    for (const row of rows) {
      const cols = row.split(',')
      if (cols.some((c) => c.trim() === '')) missingValues++
      const key = row.trim().toLowerCase()
      if (seen.has(key)) duplicateCount++
      seen.add(key)
    }

    const hasAddressCol = headers.some((h) =>
      ['address', 'banned_address', 'from', 'to', 'contract_address', 'wallet'].includes(h.toLowerCase()),
    )

    return NextResponse.json({
      fileName: file.name,
      sizeBytes: file.size,
      format: 'csv',
      schemaValid: hasAddressCol,
      headers,
      rowCount: lines.length - 1,
      sampledRows: rows.length,
      missingValues,
      duplicateCount,
      preview: rows.slice(0, 8).map((r) => r.split(',').map((c) => c.trim())),
      note: hasAddressCol
        ? 'CSV schema validated locally. Persistent dataset ingestion requires FastAPI + object storage.'
        : 'Warning: No standard Ethereum address column detected (expected address, banned_address, from, or to).',
    })
  } catch {
    return NextResponse.json({ error: 'Failed to inspect uploaded dataset.' }, { status: 500 })
  }
}