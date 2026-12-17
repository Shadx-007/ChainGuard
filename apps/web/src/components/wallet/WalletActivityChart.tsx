'use client'

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Activity, BarChart3, Clock3, ExternalLink } from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState'
import type { WalletAnalysisResponse } from '@/types/api'

export function WalletActivityChart({ analysis }: { analysis: WalletAnalysisResponse }) {
  const hasSeries = analysis.activitySeries.length > 0

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
            TRANSACTION BEHAVIOUR
          </div>
          <h2 className="mt-0.5 text-base font-semibold text-[#F3F6FC]">
            Temporal flow & ETH transfer profile
          </h2>
        </div>
        <div className="flex flex-wrap gap-3 font-mono text-[11px] text-[#A0AEC0]">
          <span>
            Frequency:{' '}
            <strong className="text-[#F3F6FC]">
              {analysis.summary.transactionFrequencyPerDay !== null
                ? `${analysis.summary.transactionFrequencyPerDay.toFixed(2)} tx/day`
                : '—'}
            </strong>
          </span>
          <span>
            Avg transfer delay:{' '}
            <strong className="text-[#F3F6FC]">
              {analysis.summary.avgTransferDelayHours !== null
                ? `${analysis.summary.avgTransferDelayHours.toFixed(2)} hrs`
                : '—'}
            </strong>
          </span>
        </div>
      </div>

      {!hasSeries ? (
        <div className="grid gap-4 md:grid-cols-2">
          <EmptyState
            icon={BarChart3}
            title="Incoming vs outgoing chart unavailable"
            description="Connect FastAPI + Etherscan V2 or load the illustrative sample to inspect transaction timelines."
          />
          <EmptyState
            icon={Activity}
            title="ETH transfer volume unavailable"
            description="Historical ETH flow series requires verified transaction history."
          />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#F3F6FC]">
                Incoming vs Outgoing Transactions
              </h3>
              <span className="font-mono text-[10px] text-[#718096]">COUNT OVER TIME</span>
            </div>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analysis.activitySeries}>
                  <CartesianGrid stroke="#1B2940" strokeDasharray="3 3" />
                  <XAxis dataKey="date" stroke="#718096" fontSize={10} />
                  <YAxis stroke="#718096" fontSize={10} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101827',
                      borderColor: '#25344B',
                      fontSize: '11px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="incomingCount" name="Incoming tx" fill="#3978F6" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="outgoingCount" name="Outgoing tx" fill="#F05267" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#F3F6FC]">ETH Transfer Volume</h3>
              <span className="font-mono text-[10px] text-[#718096]">ETH INFLOW / OUTFLOW</span>
            </div>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analysis.activitySeries}>
                  <CartesianGrid stroke="#1B2940" strokeDasharray="3 3" />
                  <XAxis dataKey="date" stroke="#718096" fontSize={10} />
                  <YAxis stroke="#718096" fontSize={10} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101827',
                      borderColor: '#25344B',
                      fontSize: '11px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Area
                    type="monotone"
                    dataKey="incomingEth"
                    name="Incoming ETH"
                    stroke="#21C7D9"
                    fill="#21C7D9"
                    fillOpacity={0.18}
                  />
                  <Area
                    type="monotone"
                    dataKey="outgoingEth"
                    name="Outgoing ETH"
                    stroke="#F5A623"
                    fill="#F5A623"
                    fillOpacity={0.15}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {analysis.largestTransfers.length > 0 && (
        <div className="rounded-[4px] border border-[#25344B] bg-[#101827]">
          <div className="flex items-center justify-between border-b border-[#1B2940] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <Clock3 className="h-3.5 w-3.5 text-[#3978F6]" />
              <h3 className="text-xs font-semibold text-[#F3F6FC]">Largest Observed Transfers</h3>
            </div>
            <span className="font-mono text-[10px] text-[#718096]">HIGHEST VALUE MOVEMENTS</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#1B2940] bg-[#0B1220] font-mono text-[10px] text-[#718096] uppercase">
                  <th className="px-4 py-2">Tx Hash</th>
                  <th className="px-4 py-2">Dir</th>
                  <th className="px-4 py-2">Counterparty</th>
                  <th className="px-4 py-2">Value</th>
                  <th className="px-4 py-2">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B2940] font-mono text-[11px]">
                {analysis.largestTransfers.map((tx) => (
                  <tr key={tx.txHash} className="hover:bg-[#142033]/50">
                    <td className="px-4 py-2">
                      <a
                        href={`https://etherscan.io/tx/${tx.txHash}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#85AAFF] hover:underline"
                      >
                        {tx.txHash.slice(0, 12)}…{tx.txHash.slice(-6)}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                    <td className="px-4 py-2">
                      <span className={tx.direction === 'out' ? 'text-[#F05267]' : 'text-[#22C58B]'}>
                        {tx.direction.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-[#A0AEC0]">
                      {tx.counterparty.slice(0, 10)}…{tx.counterparty.slice(-6)}
                    </td>
                    <td className="px-4 py-2 text-[#F3F6FC]">{tx.valueEth.toFixed(3)} ETH</td>
                    <td className="px-4 py-2 text-[#718096]">{tx.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}