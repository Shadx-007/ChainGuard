'use client'

import { Check, Copy, Database, ExternalLink } from 'lucide-react'
import { useState } from 'react'
import { StatusPill } from '@/components/ui/StatusPill'
import type { WalletAnalysisResponse } from '@/types/api'

export function WalletSummary({ analysis }: { analysis: WalletAnalysisResponse }) {
  const [copied, setCopied] = useState(false)
  const s = analysis.summary

  const copyAddr = () => {
    void navigator.clipboard?.writeText(analysis.address)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const metrics = [
    ['First observed', s.firstObserved ?? '—'],
    ['Last observed', s.lastObserved ?? '—'],
    ['Total transactions', s.totalTransactions !== null ? s.totalTransactions.toLocaleString() : '—'],
    ['Incoming transactions', s.incomingTransactions !== null ? s.incomingTransactions.toLocaleString() : '—'],
    ['Outgoing transactions', s.outgoingTransactions !== null ? s.outgoingTransactions.toLocaleString() : '—'],
    ['Unique senders', s.uniqueSenders !== null ? s.uniqueSenders.toLocaleString() : '—'],
    ['Unique receivers', s.uniqueReceivers !== null ? s.uniqueReceivers.toLocaleString() : '—'],
    ['Total incoming ETH', s.totalIncomingEth !== null ? `${s.totalIncomingEth.toFixed(3)} ETH` : '—'],
    ['Total outgoing ETH', s.totalOutgoingEth !== null ? `${s.totalOutgoingEth.toFixed(3)} ETH` : '—'],
  ]

  return (
    <section className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
          WALLET SUMMARY
        </span>
        <StatusPill
          tone={
            analysis.source === 'live-backend'
              ? 'green'
              : analysis.source === 'historical-dataset'
                ? 'blue'
                : analysis.source === 'illustrative-demo'
                  ? 'amber'
                  : 'muted'
          }
        >
          {analysis.source === 'live-backend'
            ? 'LIVE ON-CHAIN'
            : analysis.source === 'historical-dataset'
              ? 'HISTORICAL REGISTRY'
              : analysis.source === 'illustrative-demo'
                ? 'ILLUSTRATIVE DEMO'
                : 'AWAITING API'}
        </StatusPill>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 rounded border border-[#25344B] bg-[#080D18] px-3 py-2">
        <code className="truncate font-mono text-xs text-[#F3F6FC]">{analysis.address}</code>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={copyAddr}
            title="Copy address"
            aria-label="Copy wallet address"
            className="text-[#A0AEC0] hover:text-[#F3F6FC]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#22C58B]" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
          <a
            href={`https://etherscan.io/address/${analysis.address}`}
            target="_blank"
            rel="noreferrer"
            title="Inspect on Etherscan"
            aria-label="Open wallet on Etherscan"
            className="text-[#A0AEC0] hover:text-[#3978F6]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between text-[11px] text-[#A0AEC0]">
        <span>Network</span>
        <span className="font-mono text-[#F3F6FC]">{analysis.network}</span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-[#1B2940] pt-3 sm:grid-cols-3">
        {metrics.map(([label, value]) => (
          <div key={label} className="flex flex-col gap-0.5">
            <span className="text-[11px] text-[#718096]">{label}</span>
            <strong className="font-mono text-xs font-medium text-[#F3F6FC]">{value}</strong>
          </div>
        ))}
      </div>

      {analysis.source !== 'live-backend' && (
        <div className="mt-3 flex items-start gap-2 border-t border-[#1B2940] pt-3 text-[11px] text-[#A0AEC0]">
          <Database className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3978F6]" />
          <span>{analysis.caveat}</span>
        </div>
      )}
    </section>
  )
}