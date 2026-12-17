import type { DatasetsOverviewResponse } from '@/types/api'
import { StatusPill } from '@/components/ui/StatusPill'

export function DatasetStatistics({ data }: { data: DatasetsOverviewResponse | null }) {
  const stats = [
    ['Total transaction / label records', data ? data.totalRecords.toLocaleString() : '—'],
    ['Unique wallet addresses', data ? data.uniqueWallets.toLocaleString() : '—'],
    ['Phishing-associated labels', data ? data.phishingLabels.toLocaleString() : '—'],
    ['Legitimate labels', data ? data.legitimateLabels.toLocaleString() : '—'],
    ['Other / exploit / unknown labels', data ? data.unknownLabels.toLocaleString() : '—'],
    ['Missing / duplicate records', data ? data.missingOrDuplicates.toLocaleString() : '—'],
  ]

  return (
    <section className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
            VERIFIED CORPUS INVENTORY
          </div>
          <h2 className="mt-0.5 text-sm font-semibold text-[#F3F6FC]">Dataset statistics</h2>
        </div>
        <StatusPill tone={data?.source === 'historical-dataset' ? 'green' : 'muted'}>
          {data?.source === 'historical-dataset' ? 'REAL FORTA CSV INDEX' : 'NO DATASET LOADED'}
        </StatusPill>
      </div>

      <div className="mt-4 grid grid-cols-1 border-t border-l border-[#25344B] sm:grid-cols-2 lg:grid-cols-3">
        {stats.map(([label, val]) => (
          <div
            key={label}
            className="flex items-center justify-between gap-3 border-r border-b border-[#25344B] px-3.5 py-3"
          >
            <span className="text-xs text-[#A0AEC0]">{label}</span>
            <strong className="font-mono text-sm font-medium text-[#F3F6FC]">{val}</strong>
          </div>
        ))}
      </div>

      {data && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#718096]">
          <span>
            <strong className="text-[#A0AEC0]">Time coverage:</strong> {data.datasetTimeRange}
          </span>
          <span>Source: Forta Community Labelled Datasets (ChainId 1 & 10)</span>
        </div>
      )}
    </section>
  )
}