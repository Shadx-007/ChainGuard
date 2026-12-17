'use client'

import { ArrowRight, ExternalLink } from 'lucide-react'
import type { GraphEdgeData } from '@/types/api'

export function EdgeInspector({ edge }: { edge: GraphEdgeData | null }) {
  if (!edge) return null

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
          EDGE INSPECTOR
        </span>
        <span className="rounded bg-[#142033] px-2 py-0.5 font-mono text-[10px] text-[#21C7D9]">
          DIRECTED TRANSFER
        </span>
      </div>

      <div className="space-y-1.5 rounded border border-[#25344B] bg-[#080D18] p-2.5 font-mono text-[10px]">
        <div className="text-[#718096]">SENDER</div>
        <div className="break-all text-[#F3F6FC]">{edge.source}</div>
        <div className="flex items-center gap-1 py-0.5 text-[#3978F6]">
          <ArrowRight className="h-3 w-3" /> TO RECEIVER
        </div>
        <div className="break-all text-[#F3F6FC]">{edge.target}</div>
      </div>

      <dl className="space-y-2 border-t border-[#1B2940] pt-3 text-[11px]">
        <div className="flex justify-between">
          <dt className="text-[#A0AEC0]">Transaction count</dt>
          <dd className="font-mono text-[#F3F6FC]">{edge.transactionCount}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-[#A0AEC0]">Total ETH transferred</dt>
          <dd className="font-mono text-[#F3F6FC]">{edge.totalEth.toFixed(3)} ETH</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-[#A0AEC0]">First observed</dt>
          <dd className="font-mono text-[#A0AEC0]">{edge.firstObserved}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-[#A0AEC0]">Latest observed</dt>
          <dd className="font-mono text-[#A0AEC0]">{edge.latestObserved}</dd>
        </div>
      </dl>

      <div className="border-t border-[#1B2940] pt-3">
        <div className="mb-1.5 font-mono text-[10px] text-[#718096] uppercase">
          TRANSACTION HASHES ({edge.txHashes.length})
        </div>
        <div className="max-h-28 space-y-1.5 overflow-y-auto">
          {edge.txHashes.map((h) => (
            <a
              key={h}
              href={`https://etherscan.io/tx/${h}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-2 rounded border border-[#25344B] bg-[#142033] px-2 py-1 font-mono text-[10px] text-[#85AAFF] hover:border-[#3978F6]"
            >
              <span className="truncate">{h}</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}