'use client'

import { Download, FileText } from 'lucide-react'
import { ProtectedGate } from '@/components/auth/ProtectedGate'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState } from '@/components/ui/EmptyState'
import { StatusPill } from '@/components/ui/StatusPill'
import { useAuth } from '@/lib/auth/auth-context'
import { useAppContext } from '@/components/providers/app-providers'

export default function WorkspaceReportsPage() {
  const { reports } = useAuth()
  const { pushToast } = useAppContext()

  const redownload = (rep: (typeof reports)[number]) => {
    const content = JSON.stringify(rep.payload, null, 2)
    const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `chainguard-report-${rep.id}.json`
    a.click()
    URL.revokeObjectURL(url)
    pushToast({ title: 'Report downloaded', tone: 'success' })
  }

  return (
    <ProtectedGate>
      <div className="space-y-5">
        <PageHeader
          eyebrow="PRIVATE WORKSPACE · AUDITABLE ARTIFACTS"
          title="Reports"
          description="Downloadable wallet risk and forensic investigation reports preserving source provenance and model versions."
        />

        {reports.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No reports exported yet"
            description="Export a wallet risk assessment from Wallet Investigation to archive and re-download structured reports here."
          />
        ) : (
          <div className="overflow-hidden rounded-[4px] border border-[#25344B] bg-[#101827]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#25344B] bg-[#0B1220] font-mono text-[10px] text-[#718096] uppercase">
                  <th className="px-4 py-2.5">Report Title</th>
                  <th className="px-4 py-2.5">Subject</th>
                  <th className="px-4 py-2.5">Provenance</th>
                  <th className="px-4 py-2.5">Format</th>
                  <th className="px-4 py-2.5">Generated</th>
                  <th className="px-4 py-2.5">Download</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B2940]">
                {reports.map((rep) => (
                  <tr key={rep.id} className="hover:bg-[#142033]/50">
                    <td className="px-4 py-3 font-medium text-[#F3F6FC]">{rep.title}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#A0AEC0]">{rep.subject}</td>
                    <td className="px-4 py-3">
                      <StatusPill tone={rep.source === 'live-backend' ? 'green' : 'amber'}>
                        {rep.source}
                      </StatusPill>
                    </td>
                    <td className="px-4 py-3 font-mono text-[#21C7D9]">{rep.format}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#718096]">
                      {rep.createdAt.slice(0, 10)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => redownload(rep)}
                        className="inline-flex items-center gap-1 text-[#3978F6] hover:underline"
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </ProtectedGate>
  )
}