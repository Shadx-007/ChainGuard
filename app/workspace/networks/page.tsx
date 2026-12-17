'use client'

import Link from 'next/link'
import { Blocks, ExternalLink, Trash2 } from 'lucide-react'
import { ProtectedGate } from '@/components/auth/ProtectedGate'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState } from '@/components/ui/EmptyState'
import { useAuth } from '@/lib/auth/auth-context'
import { useAppContext } from '@/components/providers/app-providers'

export default function PrivateNetworksPage() {
  const { savedNetworks, deleteNetworkInvestigation } = useAuth()
  const { pushToast } = useAppContext()

  return (
    <ProtectedGate>
      <div className="space-y-5">
        <PageHeader
          eyebrow="PRIVATE WORKSPACE · GRAPH SNAPSHOTS"
          title="Private Graph Investigations"
          description="Saved transaction network subgraphs, layout notes, and multi-hop cluster snapshots."
          action={
            <Link
              href="/network"
              className="rounded bg-[#3978F6] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#2b66df]"
            >
              Open Network Explorer
            </Link>
          }
        />

        {savedNetworks.length === 0 ? (
          <EmptyState
            icon={Blocks}
            title="No private graph investigations saved"
            description="Explore a transaction graph in the Network Explorer and click Save Private Graph to archive it here."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {savedNetworks.map((net) => (
              <article
                key={net.id}
                className="flex flex-col justify-between rounded-[4px] border border-[#25344B] bg-[#101827] p-4"
              >
                <div>
                  <div className="font-mono text-[10px] text-[#21C7D9] uppercase">
                    {net.nodeCount} NODES · {net.edgeCount} EDGES
                  </div>
                  <h2 className="mt-1 text-sm font-semibold text-[#F3F6FC]">{net.title}</h2>
                  <p className="mt-1 font-mono text-[11px] text-[#718096]">{net.rootAddress}</p>
                  <p className="mt-2 text-xs text-[#A0AEC0]">{net.notes}</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[#1B2940] pt-3 text-xs">
                  <Link
                    href={`/network?sample=1`}
                    className="inline-flex items-center gap-1 text-[#3978F6] hover:underline"
                  >
                    Reopen in Explorer <ExternalLink className="h-3 w-3" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      deleteNetworkInvestigation(net.id)
                      pushToast({ title: 'Saved graph removed', tone: 'info' })
                    }}
                    aria-label="Delete saved graph"
                    className="text-[#718096] hover:text-[#F05267]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </ProtectedGate>
  )
}