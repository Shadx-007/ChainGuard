import { ShieldCheck } from 'lucide-react'
import { StatusPill } from '@/components/ui/StatusPill'
import type { DatasetProvenanceItem } from '@/types/api'

export function ProvenancePanel({ datasets }: { datasets: DatasetProvenanceItem[] }) {
  return (
    <section className="rounded-[4px] border border-[#25344B] bg-[#101827]">
      <div className="flex items-center justify-between border-b border-[#25344B] px-4 py-3">
        <div>
          <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
            PROVENANCE REGISTER
          </div>
          <h2 className="mt-0.5 text-sm font-semibold text-[#F3F6FC]">
            Verified sources, versions & processing lineage
          </h2>
        </div>
        <ShieldCheck className="h-4 w-4 text-[#22C58B]" />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#25344B] bg-[#0B1220] font-mono text-[10px] text-[#718096] uppercase">
              <th className="px-4 py-2.5">Dataset Name</th>
              <th className="px-4 py-2.5">Original Source & Citation</th>
              <th className="px-4 py-2.5">Retrieved</th>
              <th className="px-4 py-2.5">Records</th>
              <th className="px-4 py-2.5">Label Definition</th>
              <th className="px-4 py-2.5">Verification</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1B2940]">
            {datasets.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#718096]">
                  No provenance records available.
                </td>
              </tr>
            ) : (
              datasets.map((d) => (
                <tr key={d.id} className="align-top hover:bg-[#142033]/50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#F3F6FC]">{d.name}</div>
                    <div className="mt-0.5 font-mono text-[10px] text-[#718096]">{d.version}</div>
                  </td>
                  <td className="px-4 py-3 text-[#A0AEC0]">
                    <div>{d.originalSource}</div>
                    <div className="mt-0.5 text-[10px] text-[#718096]">{d.citation}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[#A0AEC0]">{d.retrievalDate}</td>
                  <td className="px-4 py-3 font-mono text-[#F3F6FC]">
                    {d.recordCount.toLocaleString()}
                  </td>
                  <td className="max-w-xs px-4 py-3 text-[11px] text-[#A0AEC0]">
                    <div>{d.labelDefinition}</div>
                    <div className="mt-1 text-[10px] text-[#718096]">
                      Steps: {d.processingSteps.join(' → ')}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill tone={d.verifiedSource ? 'green' : 'amber'}>
                      {d.verifiedSource ? 'VERIFIED SOURCE' : 'UNVERIFIED'}
                    </StatusPill>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}