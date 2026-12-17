'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Blocks, Database, Download, Fingerprint, Globe2, LockKeyhole, ShieldCheck, Upload } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatusPill } from '@/components/ui/StatusPill'
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton'
import { DatasetStatistics } from '@/components/data/DatasetStatistics'
import { ProvenancePanel } from '@/components/data/ProvenancePanel'
import { DatasetTable } from '@/components/data/DatasetTable'
import { apiClient, ApiClientError } from '@/lib/api/client'
import { useAuth } from '@/lib/auth/auth-context'
import { useAppContext } from '@/components/providers/app-providers'
import type { DatasetsOverviewResponse } from '@/types/api'

export default function DatasetsPage() {
  const router = useRouter()
  const { isAuthenticated } = useAuth()
  const { health, pushToast } = useAppContext()

  const [data, setData] = useState<DatasetsOverviewResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [uploadReport, setUploadReport] = useState<{
    fileName: string
    format: string
    schemaValid: boolean
    headers: string[]
    rowCount: number | null
    missingValues: number | null
    duplicateCount: number | null
    note: string
  } | null>(null)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    void apiClient
      .getDatasetsOverview()
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [])

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!isAuthenticated) {
      pushToast({
        title: 'Authentication required',
        description: 'Sign in to validate and import private research datasets.',
        tone: 'warning',
      })
      router.push('/login?next=/datasets')
      return
    }
    setUploading(true)
    try {
      const report = await apiClient.uploadDatasetPreview(file)
      setUploadReport(report)
      pushToast({
        title: 'Dataset schema inspected',
        description: report.note,
        tone: report.schemaValid ? 'success' : 'warning',
      })
    } catch (err) {
      pushToast({
        title: 'Upload inspection failed',
        description: err instanceof ApiClientError ? err.message : 'Unable to parse file.',
        tone: 'danger',
      })
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const exportProvenance = () => {
    if (!data) return
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'chainguard-dataset-provenance.json'
    a.click()
    URL.revokeObjectURL(url)
    pushToast({ title: 'Exported dataset provenance JSON', tone: 'success' })
  }

  const sources = [
    {
      icon: Blocks,
      title: 'Ethereum Blockchain',
      desc: 'Mainnet execution ledger (ChainId 1)',
      status: health?.ethereumProviderConnected ? ('CONNECTED' as const) : ('REQUIRES FASTAPI' as const),
      tone: health?.ethereumProviderConnected ? ('green' as const) : ('muted' as const),
    },
    {
      icon: Globe2,
      title: 'Etherscan API V2',
      desc: 'Normal/internal transactions & contract metadata',
      status: health?.ethereumProviderConnected ? ('ACTIVE' as const) : ('NOT CONFIGURED' as const),
      tone: health?.ethereumProviderConnected ? ('green' as const) : ('amber' as const),
    },
    {
      icon: Fingerprint,
      title: 'Forta & XBlock Phishing Labels',
      desc: 'Verified Forta/Luabase Etherscan label CSVs indexed locally',
      status: data?.totalRecords ? ('INDEXED (15.2K)' as const) : ('UNAVAILABLE' as const),
      tone: data?.totalRecords ? ('green' as const) : ('muted' as const),
    },
    {
      icon: Database,
      title: 'Research Dataset Imports',
      desc: 'Upload CSV or Parquet for schema & duplicate validation',
      status: isAuthenticated ? ('READY' as const) : ('AUTH REQUIRED' as const),
      tone: isAuthenticated ? ('blue' as const) : ('amber' as const),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="DATA GOVERNANCE & PROVENANCE"
        title="Datasets & Data Provenance"
        description="Inspect verified phishing-label corpora, provenance lineage, missing/duplicate audits, and schema validation for local CSV/Parquet uploads."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={exportProvenance}
              disabled={!data}
              className="inline-flex items-center gap-1.5 rounded border border-[#25344B] bg-[#101827] px-3 py-1.5 text-xs text-[#F3F6FC] hover:border-[#3978F6]"
            >
              <Download className="h-3.5 w-3.5" /> Export Provenance
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[#3978F6] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#2b66df]">
              {isAuthenticated ? <Upload className="h-3.5 w-3.5" /> : <LockKeyhole className="h-3.5 w-3.5" />}
              {uploading ? 'Validating…' : 'Upload CSV / Parquet'}
              <input
                type="file"
                accept=".csv,.parquet"
                onChange={(e) => void handleFileChange(e)}
                className="sr-only"
              />
            </label>
          </div>
        }
      />

      {/* Supported Data Sources */}
      <section className="grid gap-3 md:grid-cols-2">
        {sources.map((s) => {
          const Icon = s.icon
          return (
            <article
              key={s.title}
              className="flex items-center justify-between gap-3 rounded-[4px] border border-[#25344B] bg-[#101827] p-4"
            >
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded border border-[#2B4779] bg-[#121F39] text-[#3978F6]">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-xs font-semibold text-[#F3F6FC]">{s.title}</h2>
                  <p className="mt-0.5 text-[11px] text-[#A0AEC0]">{s.desc}</p>
                </div>
              </div>
              <StatusPill tone={s.tone}>{s.status}</StatusPill>
            </article>
          )
        })}
      </section>

      {uploadReport && (
        <section className="rounded-[4px] border border-[#2B4779] bg-[#121F39]/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#F3F6FC]">
              Upload Schema Inspection: <span className="font-mono">{uploadReport.fileName}</span>
            </div>
            <StatusPill tone={uploadReport.schemaValid ? 'green' : 'amber'}>
              {uploadReport.schemaValid ? 'SCHEMA VALID' : 'CHECK COLUMNS'}
            </StatusPill>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div>
              <span className="text-[#718096]">Format:</span>{' '}
              <strong className="font-mono text-[#F3F6FC] uppercase">{uploadReport.format}</strong>
            </div>
            <div>
              <span className="text-[#718096]">Rows:</span>{' '}
              <strong className="font-mono text-[#F3F6FC]">{uploadReport.rowCount ?? '—'}</strong>
            </div>
            <div>
              <span className="text-[#718096]">Missing cells:</span>{' '}
              <strong className="font-mono text-[#F3F6FC]">{uploadReport.missingValues ?? '—'}</strong>
            </div>
            <div>
              <span className="text-[#718096]">Duplicate rows:</span>{' '}
              <strong className="font-mono text-[#F3F6FC]">{uploadReport.duplicateCount ?? '—'}</strong>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-[#A0AEC0]">{uploadReport.note}</p>
        </section>
      )}

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : (
        <>
          <DatasetStatistics data={data} />
          <ProvenancePanel datasets={data?.datasets ?? []} />
          {data?.previewRows && data.previewRows.length > 0 && (
            <DatasetTable rows={data.previewRows} />
          )}
        </>
      )}

      <div className="flex items-center gap-2.5 rounded-[4px] border border-[#25344B] bg-[#101827] px-4 py-3 text-xs text-[#A0AEC0]">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#22C58B]" />
        <span>
          <strong className="text-[#F3F6FC]">Provenance policy:</strong> User-uploaded datasets are
          never presented as official ground-truth sources without independent verification and
          citation metadata.
        </span>
      </div>
    </div>
  )
}