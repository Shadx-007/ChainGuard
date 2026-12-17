'use client'

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BarChart3 } from 'lucide-react'
import type { ModelEvaluationMetric } from '@/types/api'

const CANDIDATE_FEATURES = [
  'In-degree',
  'Out-degree',
  'PageRank',
  'Betweenness centrality',
  'Transaction volume',
  'Unique senders',
  'Unique receivers',
  'Temporal features',
]

export function FeatureImportanceChart({ model }: { model: ModelEvaluationMetric }) {
  const hasImportance = model.featureImportance.length > 0

  return (
    <article className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
      <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
        FEATURE ATTRIBUTION
      </div>
      <h2 className="mt-0.5 text-sm font-semibold text-[#F3F6FC]">Feature importance</h2>

      {!hasImportance ? (
        <div className="mt-3 space-y-2">
          <div className="flex items-center gap-2 rounded border border-[#1B2940] bg-[#080D18] p-3 text-xs text-[#A0AEC0]">
            <BarChart3 className="h-4 w-4 text-[#718096]" />
            <span>No fitted model explanation artifact loaded. Monitored feature candidates:</span>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] text-[#718096]">
            {CANDIDATE_FEATURES.map((f) => (
              <div
                key={f}
                className="flex items-center justify-between rounded border border-[#1B2940] bg-[#0B1220] px-2.5 py-1.5"
              >
                <span>{f}</span>
                <span className="font-mono">—</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-4 h-[230px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={model.featureImportance}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 16, bottom: 4 }}
            >
              <XAxis type="number" stroke="#718096" fontSize={10} />
              <YAxis type="category" dataKey="feature" width={135} stroke="#A0AEC0" fontSize={10} />
              <Tooltip
                contentStyle={{ backgroundColor: '#101827', borderColor: '#25344B', fontSize: '11px' }}
              />
              <Bar dataKey="importance" fill="#8B5CF6" radius={[0, 2, 2, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </article>
  )
}