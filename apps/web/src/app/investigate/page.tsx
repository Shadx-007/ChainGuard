'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Activity,
  ArrowRight,
  ClipboardPaste,
  FileDown,
  FlaskConical,
  LockKeyhole,
  Network,
  Search,
  Wallet,
  X,
} from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatusPill } from '@/components/ui/StatusPill'
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton'
import { ErrorState } from '@/components/ui/ErrorState'
import { ExportDialog } from '@/components/ui/ExportDialog'
import { WalletSummary } from '@/components/wallet/WalletSummary'
import { WalletRiskCard } from '@/components/wallet/WalletRiskCard'
import { RiskBreakdown } from '@/components/wallet/RiskBreakdown'
import { WalletFeatureTable } from '@/components/wallet/WalletFeatureTable'
import { WalletActivityChart } from '@/components/wallet/WalletActivityChart'
import { apiClient, ApiClientError } from '@/lib/api/client'
import { ILLUSTRATIVE_WALLET_ANALYSIS, SAMPLE_DEMO_ADDRESS } from '@/lib/data/demo-samples'
import { useAuth } from '@/lib/auth/auth-context'
import { useAppContext } from '@/components/providers/app-providers'
import type { WalletAnalysisResponse } from '@/types/api'

const walletSchema = z.object({
  address: z
    .string()
    .trim()
    .regex(/^0x[a-fA-F0-9]{40}$/, 'Enter a valid 42-character Ethereum address beginning with 0x.'),
})

type WalletFormValues = z.infer<typeof walletSchema>

function InvestigateContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { isAuthenticated, saveInvestigation, saveReport } = useAuth()
  const { pushToast, health } = useAppContext()

  const [analysis, setAnalysis] = useState<WalletAnalysisResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState<{ message: string; code?: string } | null>(null)
  const [exportOpen, setExportOpen] = useState(false)
  const [saveNote, setSaveNote] = useState('')

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<WalletFormValues>({
    resolver: zodResolver(walletSchema),
    defaultValues: { address: searchParams.get('address') ?? '' },
  })

  const currentInput = watch('address')

  const runAnalysis = useCallback(async (address: string) => {
    setLoading(true)
    setApiError(null)
    try {
      const res = await apiClient.analyzeWallet(address)
      setAnalysis(res)
    } catch (err) {
      if (err instanceof ApiClientError) {
        setApiError({ message: err.message, code: err.code })
      } else {
        setApiError({ message: 'Unable to complete wallet analysis.', code: 'SERVER_ERROR' })
      }
      setAnalysis(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const addrParam = searchParams.get('address')
    const sampleParam = searchParams.get('sample')
    if (sampleParam === '1') {
      setValue('address', SAMPLE_DEMO_ADDRESS)
      setAnalysis(ILLUSTRATIVE_WALLET_ANALYSIS)
      return
    }
    if (addrParam && /^0x[a-fA-F0-9]{40}$/.test(addrParam.trim())) {
      setValue('address', addrParam.trim())
      void runAnalysis(addrParam.trim())
    }
  }, [runAnalysis, searchParams, setValue])

  const onSubmit = (values: WalletFormValues) => {
    void runAnalysis(values.address)
  }

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (text) {
        setValue('address', text.trim(), { shouldValidate: true })
      }
    } catch {
      pushToast({
        title: 'Clipboard access blocked',
        description: 'Paste manually using Ctrl+V / Cmd+V.',
        tone: 'warning',
      })
    }
  }

  const loadSample = () => {
    setApiError(null)
    setValue('address', SAMPLE_DEMO_ADDRESS, { shouldValidate: true })
    setAnalysis(ILLUSTRATIVE_WALLET_ANALYSIS)
    pushToast({
      title: 'Illustrative demo sample loaded',
      description: 'Sample combines a real Forta phishing tag with illustrative feature/tx fixtures.',
      tone: 'warning',
    })
  }

  const handleSaveInvestigation = () => {
    if (!analysis) return
    if (!isAuthenticated) {
      pushToast({
        title: 'Authentication required',
        description: 'Sign in to save wallet investigations to your workspace.',
        tone: 'warning',
      })
      router.push('/login?next=/investigate')
      return
    }
    saveInvestigation({
      walletAddress: analysis.address,
      title: `Wallet Investigation · ${analysis.address.slice(0, 10)}…`,
      investigationDate: new Date().toISOString(),
      analysisVersion: analysis.modelVersion,
      prediction: analysis.outcome,
      probability: analysis.predictedProbability,
      source: analysis.source,
      notes: saveNote.trim() || analysis.explanations[0] || 'Saved from Wallet Risk Assessment.',
    })
    setSaveNote('')
    pushToast({
      title: 'Investigation saved',
      description: 'View or manage it under Workspace → Saved Investigations.',
      tone: 'success',
    })
  }

  const markdownReport = analysis
    ? [
        `# ChainGuard Wallet Risk Report`,
        `- **Wallet Address:** \`${analysis.address}\``,
        `- **Network:** ${analysis.network}`,
        `- **Data Source:** ${analysis.source}`,
        `- **Outcome:** ${analysis.outcome} (${analysis.riskCategory})`,
        `- **Predicted Probability:** ${analysis.predictedProbability !== null ? `${(analysis.predictedProbability * 100).toFixed(1)}%` : 'Unavailable'}`,
        `- **Model Version:** ${analysis.modelVersion}`,
        `- **Analysis Timestamp:** ${analysis.analysisTimestamp}`,
        ``,
        `## Explanations`,
        ...analysis.explanations.map((e) => `- ${e}`),
        ``,
        `> Caveat: ${analysis.caveat}`,
      ].join('\n')
    : ''

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="PUBLIC ANALYSIS · ETHEREUM MAINNET"
        title="Wallet Risk Assessment"
        description="Validate an Ethereum wallet address, query verified Forta threat registries, and inspect graph/behavioural risk signals without signing in."
        action={
          <StatusPill tone={health?.mlModelLoaded ? 'green' : 'amber'}>
            {health?.mlModelLoaded ? 'ML INFERENCE ACTIVE' : 'FORTA LOOKUP + DEMO MODE'}
          </StatusPill>
        }
      />

      <section className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4 sm:p-5">
        <div className="mb-2 flex items-center justify-between font-mono text-[10px] tracking-wider text-[#A0AEC0] uppercase">
          <span>ETHEREUM WALLET ADDRESS</span>
          <span className="text-[#718096]">42-CHAR HEX (0x...)</span>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="flex flex-1 items-center gap-2.5 rounded-[3px] border border-[#25344B] bg-[#080D18] px-3 py-2 focus-within:border-[#3978F6]">
              <Wallet className="h-4 w-4 shrink-0 text-[#718096]" />
              <input
                {...register('address')}
                placeholder="Enter Ethereum wallet address (0x...)"
                aria-label="Ethereum wallet address"
                className="w-full bg-transparent font-mono text-xs text-[#F3F6FC] outline-none placeholder:font-sans placeholder:text-[#718096]"
              />
              {currentInput && (
                <button
                  type="button"
                  onClick={() => setValue('address', '')}
                  aria-label="Clear address"
                  className="text-[#718096] hover:text-[#F3F6FC]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => void handlePaste()}
                title="Paste from clipboard"
                aria-label="Paste address"
                className="text-[#718096] hover:text-[#F3F6FC]"
              >
                <ClipboardPaste className="h-4 w-4" />
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-[3px] bg-[#3978F6] px-5 text-xs font-semibold text-white hover:bg-[#2b66df] disabled:opacity-50"
            >
              <Search className="h-3.5 w-3.5" />
              {loading ? 'Analysing…' : 'Analyse Wallet'}
            </button>
          </div>

          {errors.address && (
            <p role="alert" className="mt-2 text-xs text-[#F05267]">
              {errors.address.message}
            </p>
          )}
        </form>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#1B2940] pt-3 text-[11px] text-[#718096]">
          <span className="inline-flex items-center gap-1.5">
            <LockKeyhole className="h-3.5 w-3.5" /> Public address lookup checks 15,260+ real Forta
            historical labels immediately.
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setValue('address', SAMPLE_DEMO_ADDRESS)
                void runAnalysis(SAMPLE_DEMO_ADDRESS)
              }}
              className="text-[#21C7D9] hover:underline"
            >
              Test real Forta label lookup
            </button>
            <button type="button" onClick={loadSample} className="text-[#3978F6] hover:underline">
              Load full illustrative sample →
            </button>
          </div>
        </div>
      </section>

      {apiError && (
        <ErrorState
          title="Analysis Request Failed"
          message={apiError.message}
          code={apiError.code}
          onRetry={() => currentInput && void runAnalysis(currentInput)}
        />
      )}

      {loading && <LoadingSkeleton rows={5} />}

      {!loading && analysis && (
        <>
          {analysis.source === 'illustrative-demo' && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#5D4927] bg-[#241E14] px-4 py-2.5 text-xs text-[#F5A623]"
            >
              <span>
                <strong>ILLUSTRATIVE DEMO SAMPLE:</strong> Transaction metrics, graph features, and
                ML score are synthetic research fixtures—not live blockchain inference.
              </span>
              <span className="font-mono text-[10px]">DEMO FIXTURE</span>
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
            <WalletRiskCard analysis={analysis} />
            <WalletSummary analysis={analysis} />
          </div>

          <RiskBreakdown analysis={analysis} />

          <WalletFeatureTable features={analysis.features} />

          <WalletActivityChart analysis={analysis} />

          <section className="flex flex-col justify-between gap-3 rounded-[4px] border border-[#25344B] bg-[#101827] p-4 md:flex-row md:items-center">
            <div className="flex flex-1 items-center gap-2">
              <input
                value={saveNote}
                onChange={(e) => setSaveNote(e.target.value)}
                placeholder="Optional analyst note before saving investigation..."
                className="w-full max-w-md rounded border border-[#25344B] bg-[#080D18] px-3 py-1.5 text-xs text-[#F3F6FC] outline-none placeholder:text-[#718096]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/network?address=${encodeURIComponent(analysis.address)}${
                  analysis.source === 'illustrative-demo' ? '&sample=1' : ''
                }`}
                className="inline-flex items-center gap-1.5 rounded border border-[#25344B] bg-[#142033] px-3 py-2 text-xs text-[#F3F6FC] hover:border-[#3978F6]"
              >
                <Network className="h-3.5 w-3.5 text-[#21C7D9]" /> Explore Network
              </Link>
              <Link
                href={`/transactions?address=${encodeURIComponent(analysis.address)}${
                  analysis.source === 'illustrative-demo' ? '&sample=1' : ''
                }`}
                className="inline-flex items-center gap-1.5 rounded border border-[#25344B] bg-[#142033] px-3 py-2 text-xs text-[#F3F6FC] hover:border-[#3978F6]"
              >
                <Activity className="h-3.5 w-3.5 text-[#3978F6]" /> View Transactions
              </Link>
              <button
                type="button"
                onClick={() => setExportOpen(true)}
                className="inline-flex items-center gap-1.5 rounded border border-[#25344B] bg-[#142033] px-3 py-2 text-xs text-[#F3F6FC] hover:border-[#3978F6]"
              >
                <FileDown className="h-3.5 w-3.5" /> Export Report
              </button>
              <button
                type="button"
                onClick={handleSaveInvestigation}
                className="inline-flex items-center gap-1.5 rounded bg-[#3978F6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2b66df]"
              >
                <LockKeyhole className="h-3.5 w-3.5" /> Save Investigation
              </button>
            </div>
          </section>

          <ExportDialog
            open={exportOpen}
            title="Export Wallet Risk Report"
            subject={analysis.address}
            provenanceNote={`${analysis.source} · ${analysis.modelVersion}`}
            jsonPayload={analysis}
            markdownText={markdownReport}
            onClose={() => setExportOpen(false)}
            onRecordExport={(fmt) => {
              if (isAuthenticated) {
                saveReport({
                  title: `Wallet Risk Report · ${analysis.address.slice(0, 10)}…`,
                  reportType: 'wallet-risk',
                  subject: analysis.address,
                  source: analysis.source,
                  modelVersion: analysis.modelVersion,
                  format: fmt,
                  payload: analysis,
                })
              }
            }}
          />
        </>
      )}

      {!loading && !analysis && !apiError && (
        <section className="rounded-[4px] border border-[#25344B] bg-[#101827] p-8 text-center">
          <FlaskConical className="mx-auto mb-3 h-7 w-7 text-[#3978F6]" />
          <h2 className="text-sm font-semibold text-[#F3F6FC]">Ready for wallet inspection</h2>
          <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-[#A0AEC0]">
            Enter any Ethereum address above to check against the Forta historical threat dataset or
            query the FastAPI ML inference service. You can also load the clearly marked illustrative
            sample to inspect feature attributions and transfer curves.
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <button
              type="button"
              onClick={loadSample}
              className="inline-flex items-center gap-1.5 rounded bg-[#3978F6] px-4 py-2 text-xs font-medium text-white hover:bg-[#2b66df]"
            >
              Load illustrative sample <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      )}
    </div>
  )
}

export default function InvestigatePage() {
  return (
    <Suspense fallback={<LoadingSkeleton rows={6} />}>
      <InvestigateContent />
    </Suspense>
  )
}