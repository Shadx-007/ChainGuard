'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ExternalLink, FolderKanban, Trash2 } from 'lucide-react'
import { ProtectedGate } from '@/components/auth/ProtectedGate'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatusPill } from '@/components/ui/StatusPill'
import { EmptyState } from '@/components/ui/EmptyState'
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog'
import { useAuth } from '@/lib/auth/auth-context'
import { useAppContext } from '@/components/providers/app-providers'

export default function SavedInvestigationsPage() {
  const { savedInvestigations, deleteInvestigation } = useAuth()
  const { pushToast } = useAppContext()
  const [confirmId, setConfirmId] = useState<string | null>(null)

  return (
    <ProtectedGate>
      <div className="space-y-5">
        <PageHeader
          eyebrow="PRIVATE WORKSPACE · ANALYST RECORDS"
          title="Saved Investigations"
          description="Persisted wallet risk assessments, prediction provenance, and analyst investigation notes."
          action={
            <Link
              href="/investigate"
              className="rounded bg-[#3978F6] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#2b66df]"
            >
              + New Wallet Investigation
            </Link>
          }
        />

        {savedInvestigations.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No saved investigations yet"
            description="Run a wallet assessment and click Save Investigation to preserve the address, model version, and notes here."
            action={
              <Link
                href="/investigate"
                className="rounded bg-[#3978F6] px-4 py-2 text-xs font-medium text-white"
              >
                Open Wallet Risk Assessment
              </Link>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-[4px] border border-[#25344B] bg-[#101827]">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#25344B] bg-[#0B1220] font-mono text-[10px] text-[#718096] uppercase">
                    <th className="px-4 py-2.5">Wallet Address</th>
                    <th className="px-4 py-2.5">Outcome</th>
                    <th className="px-4 py-2.5">Probability</th>
                    <th className="px-4 py-2.5">Source / Model</th>
                    <th className="px-4 py-2.5">Notes</th>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B2940]">
                  {savedInvestigations.map((inv) => (
                    <tr key={inv.id} className="hover:bg-[#142033]/50">
                      <td className="px-4 py-3 font-mono text-[11px] text-[#F3F6FC]">
                        {inv.walletAddress.slice(0, 12)}…{inv.walletAddress.slice(-6)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill
                          tone={
                            inv.prediction === 'phishing-associated'
                              ? 'red'
                              : inv.prediction === 'no-known-association'
                                ? 'green'
                                : 'amber'
                          }
                        >
                          {inv.prediction}
                        </StatusPill>
                      </td>
                      <td className="px-4 py-3 font-mono text-[#F3F6FC]">
                        {inv.probability !== null ? `${(inv.probability * 100).toFixed(1)}%` : '—'}
                      </td>
                      <td className="px-4 py-3 text-[11px] text-[#A0AEC0]">
                        <div>{inv.source}</div>
                        <div className="font-mono text-[10px] text-[#718096]">{inv.analysisVersion}</div>
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 text-[#A0AEC0]">{inv.notes}</td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#718096]">
                        {inv.investigationDate.slice(0, 10)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Link
                            href={`/investigate?address=${encodeURIComponent(inv.walletAddress)}`}
                            className="inline-flex items-center gap-1 text-[#3978F6] hover:underline"
                          >
                            Open <ExternalLink className="h-3 w-3" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setConfirmId(inv.id)}
                            aria-label="Delete investigation"
                            className="text-[#718096] hover:text-[#F05267]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <ConfirmationDialog
          open={Boolean(confirmId)}
          title="Delete saved investigation?"
          description="This permanently removes the saved investigation record from your workspace."
          confirmLabel="Delete"
          destructive
          onCancel={() => setConfirmId(null)}
          onConfirm={() => {
            if (confirmId) {
              deleteInvestigation(confirmId)
              pushToast({ title: 'Investigation deleted', tone: 'info' })
            }
            setConfirmId(null)
          }}
        />
      </div>
    </ProtectedGate>
  )
}