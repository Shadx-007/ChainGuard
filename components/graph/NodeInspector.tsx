'use client'

import Link from 'next/link'
import { ArrowDownLeft, ArrowUpRight, Copy, EyeOff, Network, Sparkles } from 'lucide-react'
import { StatusPill } from '@/components/ui/StatusPill'
import type { GraphNodeData } from '@/types/api'

export function NodeInspector({
  node,
  onHighlightIncoming,
  onHighlightOutgoing,
  onExpandNeighbours,
  onHideNode,
  onCopyAddress,
}: {
  node: GraphNodeData | null
  onHighlightIncoming: () => void
  onHighlightOutgoing: () => void
  onExpandNeighbours: () => void
  onHideNode: () => void
  onCopyAddress: (addr: string) => void
}) {
  if (!node) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
        <Network className="mb-2.5 h-6 w-6 text-[#3978F6]/60" />
        <div className="text-xs font-medium text-[#F3F6FC]">Select a wallet node</div>
        <p className="mt-1 text-[11px] leading-relaxed text-[#718096]">
          Click any node or directed edge in the canvas to inspect degree, volume, and label metadata.
        </p>
      </div>
    )
  }

  const tone =
    node.category === 'phishing'
      ? 'red'
      : node.category === 'legitimate'
        ? 'green'
        : node.category === 'unknown'
          ? 'amber'
          : 'blue'

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
          NODE INSPECTOR
        </span>
        <StatusPill tone={tone}>{node.category}</StatusPill>
      </div>

      <div className="flex items-center justify-between gap-2 rounded border border-[#25344B] bg-[#080D18] px-2.5 py-2">
        <code className="truncate font-mono text-[11px] text-[#F3F6FC]" title={node.address}>
          {node.address}
        </code>
        <button
          type="button"
          onClick={() => onCopyAddress(node.address)}
          aria-label="Copy wallet address"
          className="shrink-0 text-[#718096] hover:text-[#F3F6FC]"
        >
          <Copy className="h-3.5 w-3.5" />
        </button>
      </div>

      {node.verifiedLabel && (
        <div className="rounded border border-[#25344B] bg-[#142033] px-2.5 py-1.5 text-[11px] text-[#F3F6FC]">
          <span className="text-[#718096]">Label: </span>
          <span className="font-mono">{node.verifiedLabel}</span>
        </div>
      )}

      <dl className="space-y-2 border-t border-[#1B2940] pt-3 text-[11px]">
        <div className="flex justify-between">
          <dt className="text-[#A0AEC0]">Risk probability</dt>
          <dd className="font-mono text-[#F3F6FC]">
            {node.riskProbability !== null ? `${(node.riskProbability * 100).toFixed(1)}%` : 'Unavailable'}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-[#A0AEC0]">Incoming degree</dt>
          <dd className="font-mono text-[#F3F6FC]">{node.incomingDegree}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-[#A0AEC0]">Outgoing degree</dt>
          <dd className="font-mono text-[#F3F6FC]">{node.outgoingDegree}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-[#A0AEC0]">Transaction count</dt>
          <dd className="font-mono text-[#F3F6FC]">{node.transactionCount}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-[#A0AEC0]">Total ETH transferred</dt>
          <dd className="font-mono text-[#F3F6FC]">{node.totalEth.toFixed(2)} ETH</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-[#A0AEC0]">Connected wallets</dt>
          <dd className="font-mono text-[#F3F6FC]">{node.connectedWalletCount}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-[#A0AEC0]">Last observed</dt>
          <dd className="font-mono text-[#A0AEC0]">{node.lastObserved ?? '—'}</dd>
        </div>
      </dl>

      <div className="grid grid-cols-2 gap-1.5 border-t border-[#1B2940] pt-3">
        <button
          type="button"
          onClick={onHighlightIncoming}
          className="inline-flex items-center justify-center gap-1 rounded border border-[#25344B] bg-[#142033] px-2 py-1.5 text-[11px] text-[#F3F6FC] hover:bg-[#1B2940]"
        >
          <ArrowDownLeft className="h-3 w-3 text-[#21C7D9]" /> Incoming
        </button>
        <button
          type="button"
          onClick={onHighlightOutgoing}
          className="inline-flex items-center justify-center gap-1 rounded border border-[#25344B] bg-[#142033] px-2 py-1.5 text-[11px] text-[#F3F6FC] hover:bg-[#1B2940]"
        >
          <ArrowUpRight className="h-3 w-3 text-[#F5A623]" /> Outgoing
        </button>
        <button
          type="button"
          onClick={onExpandNeighbours}
          className="inline-flex items-center justify-center gap-1 rounded border border-[#25344B] bg-[#142033] px-2 py-1.5 text-[11px] text-[#F3F6FC] hover:bg-[#1B2940]"
        >
          <Sparkles className="h-3 w-3 text-[#3978F6]" /> Expand
        </button>
        <button
          type="button"
          onClick={onHideNode}
          className="inline-flex items-center justify-center gap-1 rounded border border-[#25344B] bg-[#142033] px-2 py-1.5 text-[11px] text-[#A0AEC0] hover:text-[#F05267]"
        >
          <EyeOff className="h-3 w-3" /> Hide node
        </button>
      </div>

      <Link
        href={`/investigate?address=${encodeURIComponent(node.address)}`}
        className="mt-1 inline-flex items-center justify-center rounded bg-[#3978F6] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2b66df]"
      >
        Assess Wallet Risk
      </Link>
    </div>
  )
}