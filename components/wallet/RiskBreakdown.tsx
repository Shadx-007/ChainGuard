'use client'

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ShieldAlert, ShieldCheck } from 'lucide-react'
import { StatusPill } from '@/components/ui/StatusPill'
import type { WalletAnalysisResponse } from '@/types/api'

const DEFAULT_FEATURES = [
  'In-degree',
  'Out-degree',
  'PageRank',
  'Betweenness centrality',
  'Clustering coefficient',
  'Transaction frequency',
  'Average transaction value',
  'Transaction timing',
  'Risky-neighbour ratio',
]

export function RiskBreakdown({ analysis }: { analysis: WalletAnalysisResponse }) {
  const hasFeatures = analysis.features.length > 0

  return (
    <section className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
            EXPLAINABLE FEATURE SIGNALS
          </div>
          <h2 className="mt-0.5 text-sm font-semibold text-[#F3F6FC]">
            Risk breakdown & pipeline attribution
          </h2>
        </div>
        <StatusPill tone={hasFeatures ? 'blue' : 'muted'}>
          {hasFeatures ? `${analysis.features.length} FEATURES EVALUATED` : 'AWAITING FEATURE VECTOR'}
        </StatusPill>
      </div>

      {hasFeatures ? (
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          {/* Horizontal Feature Bars */}
          <div className="space-y-2.5">
            {analysis.features.map((f) => {
              const barColor =
                f.direction === 'risk-increasing'
                  ? '#F05267'
                  : f.direction === 'risk-mitigating'
                    ? '#22C58B'
                    : '#3978F6'
              return (
                <div key={f.key} className="border-t border-[#1B2940] pt-2 first:border-t-0 first:pt-0">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#F3F6FC]">{f.label}</span>
                    <span className="font-mono text-[11px] text-[#A0AEC0]">{f.formattedValue}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#142033]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${f.normalizedImpact}%`, backgroundColor: barColor }}
                      />
                    </div>
                    <span className="w-9 text-right font-mono text-[10px] text-[#718096]">
                      {f.normalizedImpact}%
                    </span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Recharts Feature Contribution Chart */}
          <div className="flex flex-col rounded border border-[#1B2940] bg-[#080D18] p-3">
            <div className="mb-2 font-mono text-[10px] text-[#718096] uppercase">
              RELATIVE FEATURE CONTRIBUTION INDEX (0–100)
            </div>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analysis.features}
                  layout="vertical"
                  margin={{ top: 4, right: 14, left: 10, bottom: 4 }}
                >
                  <XAxis type="number" domain={[0, 100]} stroke="#718096" fontSize={10} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={130}
                    stroke="#A0AEC0"
                    fontSize={10}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101827',
                      borderColor: '#25344B',
                      fontSize: '11px',
                      color: '#F3F6FC',
                    }}
                  />
                  <Bar dataKey="normalizedImpact" radius={[0, 2, 2, 0]}>
                    {analysis.features.map((entry) => (
                      <Cell
                        key={entry.key}
                        fill={
                          entry.direction === 'risk-increasing'
                            ? '#F05267'
                            : entry.direction === 'risk-mitigating'
                              ? '#22C58B'
                              : '#3978F6'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 divide-y divide-[#1B2940]">
          {DEFAULT_FEATURES.map((f) => (
            <div key={f} className="grid grid-cols-[180px_1fr_40px] items-center gap-3 py-2 text-xs">
              <span className="text-[#A0AEC0]">{f}</span>
              <div className="h-1.5 rounded bg-[#142033]" />
              <span className="text-right font-mono text-[#718096]">—</span>
            </div>
          ))}
        </div>
      )}

      {/* WHY WAS THIS WALLET FLAGGED? */}
      <div className="mt-4 rounded border border-[#25344B] bg-[#142033]/70 p-3.5">
        <div className="flex items-center gap-2">
          {analysis.outcome === 'phishing-associated' ? (
            <ShieldAlert className="h-4 w-4 text-[#F05267]" />
          ) : (
            <ShieldCheck className="h-4 w-4 text-[#3978F6]" />
          )}
          <h3 className="font-mono text-xs font-semibold tracking-wider text-[#F3F6FC] uppercase">
            WHY WAS THIS WALLET FLAGGED?
          </h3>
        </div>
        <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#A0AEC0]">
          {analysis.explanations.map((line, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#3978F6]" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}