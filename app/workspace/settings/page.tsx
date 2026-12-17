'use client'

import { RefreshCw, Server, ShieldCheck } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatusPill } from '@/components/ui/StatusPill'
import { useAppContext } from '@/components/providers/app-providers'

export default function SettingsPage() {
  const { health, checkingHealth, refreshHealth } = useAppContext()
  const supaConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  )

  const rows = [
    {
      name: 'FastAPI Analysis Backend',
      detail: 'Vercel Service Binding (API_SERVICE_URL) / FASTAPI_BASE_URL + FASTAPI_BEARER_TOKEN',
      ok: Boolean(health?.backendConnected),
      status: health?.backendConnected ? 'ONLINE' : 'NOT CONNECTED',
    },
    {
      name: 'Forta & HuggingFace Label Corpus',
      detail: 'Forta CSV (15.2k) + address_data_combined (14.1k) + fesevu (114.7k)',
      ok: Boolean(health?.historicalDatasetAvailable),
      status: health?.historicalDatasetAvailable ? 'INDEXED (144K+)' : 'UNAVAILABLE',
    },
    {
      name: 'ML Inference Models',
      detail: 'Random Forest, XGBoost, and PyTorch GCN trained artifacts',
      ok: Boolean(health?.mlModelLoaded),
      status: health?.mlModelLoaded ? health.loadedModels.join(', ') : 'NOT DEPLOYED',
    },
    {
      name: 'Ethereum Provider (Etherscan V2 / JSON-RPC / Blockscout)',
      detail: 'Live Mainnet RPC & Blockscout transaction history retrieval',
      ok: Boolean(health?.ethereumProviderConnected),
      status: health?.ethereumProviderConnected ? 'CONNECTED (ETH MAINNET)' : 'NOT CONFIGURED',
    },
    {
      name: 'PostgreSQL / Supabase Auth',
      detail: 'Persistent investigation storage and Supabase identity management',
      ok: Boolean(health?.databaseConnected) || supaConfigured,
      status:
        health?.databaseConnected || supaConfigured ? 'SUPABASE CONNECTED' : 'LOCAL FALLBACK',
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="INFRASTRUCTURE & ENVIRONMENT"
        title="Settings & Service Status"
        description="Inspect backend connectivity, Ethereum Mainnet RPC/Explorer status, Supabase Auth, and ML registry availability without exposing private secrets in browser code."
        action={
          <button
            type="button"
            disabled={checkingHealth}
            onClick={() => void refreshHealth()}
            className="inline-flex items-center gap-1.5 rounded bg-[#3978F6] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#2b66df]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checkingHealth ? 'animate-spin' : ''}`} />
            Recheck Health
          </button>
        }
      />

      <div className="divide-y divide-[#1B2940] rounded-[4px] border border-[#25344B] bg-[#101827]">
        {rows.map((r) => (
          <div
            key={r.name}
            className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <Server className="mt-0.5 h-4 w-4 shrink-0 text-[#3978F6]" />
              <div>
                <div className="text-xs font-semibold text-[#F3F6FC]">{r.name}</div>
                <div className="mt-0.5 text-[11px] text-[#A0AEC0]">{r.detail}</div>
              </div>
            </div>
            <StatusPill tone={r.ok ? 'green' : 'amber'}>{r.status}</StatusPill>
          </div>
        ))}
      </div>

      <div className="flex items-start gap-2.5 rounded-[4px] border border-[#25344B] bg-[#101827] p-4 text-xs text-[#A0AEC0]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#22C58B]" />
        <div>
          <strong className="text-[#F3F6FC]">Security rule:</strong> Private keys (
          <code className="font-mono">FASTAPI_BEARER_TOKEN</code>,{' '}
          <code className="font-mono">ETHERSCAN_API_KEY</code>, database credentials) are read
          strictly server-side and are never embedded in browser bundles.
        </div>
      </div>
    </div>
  )
}