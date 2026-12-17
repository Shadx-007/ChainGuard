'use client'

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Database, Download, RefreshCw, Search, SlidersHorizontal } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatusPill } from '@/components/ui/StatusPill'
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton'
import { TransactionTable } from '@/components/data/TransactionTable'
import { ILLUSTRATIVE_TRANSACTIONS } from '@/lib/data/demo-samples'
import { apiClient } from '@/lib/api/client'
import { useAppContext } from '@/components/providers/app-providers'
import type { DataProvenanceSource, TransactionRecord } from '@/types/api'

function TransactionsContent() {
  const searchParams = useSearchParams()
  const { pushToast } = useAppContext()

  const addrParam = searchParams.get('address') ?? ''
  const [records, setRecords] = useState<TransactionRecord[]>([])
  const [source, setSource] = useState<DataProvenanceSource>('unavailable')
  const [loading, setLoading] = useState(true)
  const [feedMode, setFeedMode] = useState<'auto' | 'historical' | 'demo'>(
    searchParams.get('sample') === '1' ? 'demo' : 'auto',
  )
  const [query, setQuery] = useState('')
  const [minVal, setMinVal] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const loadFeed = useCallback(async (mode: 'auto' | 'historical' | 'demo', address?: string) => {
    setLoading(true)
    if (mode === 'demo') {
      setRecords(ILLUSTRATIVE_TRANSACTIONS)
      setSource('illustrative-demo')
      setLoading(false)
      return
    }
    try {
      const res = await apiClient.getTransactions(address || undefined, mode)
      if (res && res.records.length > 0) {
        setRecords(res.records)
        setSource(res.source)
      } else {
        setRecords([])
        setSource('unavailable')
      }
    } catch {
      setRecords([])
      setSource('unavailable')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadFeed(feedMode, addrParam || undefined)
  }, [addrParam, feedMode, loadFeed])

  const filtered = useMemo(() => {
    return records.filter((r) => {
      const q = query.trim().toLowerCase()
      if (
        q &&
        !r.hash.toLowerCase().includes(q) &&
        !r.from.toLowerCase().includes(q) &&
        !r.to.toLowerCase().includes(q)
      ) {
        return false
      }
      if (minVal && r.valueEth < Number(minVal)) return false
      if (statusFilter !== 'all' && r.status !== statusFilter) return false
      const day = r.timestamp.slice(0, 10)
      if (dateFrom && day < dateFrom) return false
      if (dateTo && day > dateTo) return false
      return true
    })
  }, [dateFrom, dateTo, minVal, query, records, statusFilter])

  const analyticsData = useMemo(() => {
    const map = new Map<string, { day: string; volumeEth: number; incoming: number; outgoing: number }>()
    for (const tx of filtered) {
      const day = tx.timestamp.slice(0, 13)
      const cur = map.get(day) ?? { day, volumeEth: 0, incoming: 0, outgoing: 0 }
      cur.volumeEth += tx.valueEth
      if (tx.direction === 'in') cur.incoming += 1
      else cur.outgoing += 1
      map.set(day, cur)
    }
    return Array.from(map.values()).sort((a, b) => a.day.localeCompare(b.day)).slice(-15)
  }, [filtered])

  const exportCsv = () => {
    if (filtered.length === 0) {
      pushToast({ title: 'No records to export', tone: 'warning' })
      return
    }
    const header = 'hash,from,to,value_eth,timestamp,block_number,gas_used,status\n'
    const rows = filtered
      .map((r) => `${r.hash},${r.from},${r.to},${r.valueEth},${r.timestamp},${r.blockNumber},${r.gasUsed},${r.status}`)
      .join('\n')
    const url = URL.createObjectURL(new Blob([header + rows], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `chainguard-transactions-${source}.csv`
    a.click()
    URL.revokeObjectURL(url)
    pushToast({ title: 'CSV exported', description: `${filtered.length} rows (${source})`, tone: 'success' })
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={addrParam ? `ON-CHAIN LEDGER · ${addrParam.slice(0, 12)}…` : 'ON-CHAIN LEDGER EXPLORER'}
        title="Transaction Intelligence"
        description="Searchable Ethereum transfer ledger powered by live Ethereum Mainnet Explorer (Blockscout / RPC) and the fesevu/ethereum_fraud_dataset_by_activity corpus."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Transaction data source"
              value={feedMode}
              onChange={(e) => setFeedMode(e.target.value as 'auto' | 'historical' | 'demo')}
              className="rounded border border-[#25344B] bg-[#101827] px-2.5 py-1.5 text-xs text-[#F3F6FC]"
            >
              <option value="auto">Live Mainnet (Auto Fallback)</option>
              <option value="historical">Historical fesevu Corpus</option>
              <option value="demo">Illustrative Sample</option>
            </select>
            <button
              type="button"
              onClick={() => void loadFeed(feedMode, addrParam || undefined)}
              className="inline-flex items-center gap-1.5 rounded border border-[#25344B] bg-[#101827] px-3 py-1.5 text-xs text-[#F3F6FC] hover:border-[#3978F6]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded border border-[#25344B] bg-[#101827] px-3 py-1.5 text-xs text-[#F3F6FC] hover:border-[#3978F6]"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
        }
      />

      {source === 'illustrative-demo' && (
        <div className="rounded border border-[#5D4927] bg-[#241E14] px-4 py-2.5 text-xs text-[#F5A623]">
          <strong>ILLUSTRATIVE SAMPLE LEDGER:</strong> These records are synthetic demonstration
          fixtures for table and analytics inspection—never fabricated live blockchain claims.
        </div>
      )}

      <section className="grid gap-2.5 rounded-[4px] border border-[#25344B] bg-[#101827] p-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="flex items-center gap-2 rounded border border-[#25344B] bg-[#080D18] px-2.5 py-1.5 lg:col-span-2">
          <Search className="h-3.5 w-3.5 text-[#718096]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by tx hash or 0x wallet address..."
            className="w-full bg-transparent font-mono text-xs text-[#F3F6FC] outline-none placeholder:font-sans placeholder:text-[#718096]"
          />
        </div>

        <label className="flex items-center gap-2 rounded border border-[#25344B] bg-[#080D18] px-2.5 py-1.5 text-xs text-[#A0AEC0]">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#718096]" />
          <span>Min ETH</span>
          <input
            type="number"
            min="0"
            step="0.1"
            value={minVal}
            onChange={(e) => setMinVal(e.target.value)}
            className="w-full bg-transparent font-mono text-xs text-[#F3F6FC] outline-none"
          />
        </label>

        <div className="flex items-center gap-1.5">
          <input
            type="date"
            aria-label="From date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full rounded border border-[#25344B] bg-[#080D18] px-2 py-1.5 font-mono text-[11px] text-[#F3F6FC]"
          />
          <input
            type="date"
            aria-label="To date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full rounded border border-[#25344B] bg-[#080D18] px-2 py-1.5 font-mono text-[11px] text-[#F3F6FC]"
          />
        </div>

        <select
          aria-label="Transaction status filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded border border-[#25344B] bg-[#080D18] px-2.5 py-1.5 text-xs text-[#F3F6FC]"
        >
          <option value="all">All statuses</option>
          <option value="success">Success only</option>
          <option value="failed">Failed only</option>
        </select>
      </section>

      {loading ? (
        <LoadingSkeleton rows={6} />
      ) : (
        <TransactionTable
          records={filtered}
          sourceLabel={
            source === 'live-backend'
              ? 'LIVE ETH MAINNET'
              : source === 'historical-dataset'
                ? 'HISTORICAL CORPUS (FESEVU)'
                : source === 'illustrative-demo'
                  ? 'ILLUSTRATIVE DEMO'
                  : 'NO DATA SOURCE'
          }
        />
      )}

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-mono text-[10px] text-[#718096] uppercase">ANALYTICS 01</div>
              <h3 className="text-sm font-semibold text-[#F3F6FC]">ETH Transfer Volume Over Time</h3>
            </div>
            <StatusPill tone={analyticsData.length > 0 ? 'blue' : 'muted'}>
              {analyticsData.length > 0 ? 'ACTIVE' : 'AWAITING DATA'}
            </StatusPill>
          </div>
          {analyticsData.length === 0 ? (
            <div className="mt-4 flex h-[180px] flex-col items-center justify-center text-xs text-[#718096]">
              <Database className="mb-2 h-5 w-5" />
              Awaiting transaction records
            </div>
          ) : (
            <div className="mt-4 h-[180px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analyticsData}>
                  <CartesianGrid stroke="#1B2940" strokeDasharray="3 3" />
                  <XAxis dataKey="day" stroke="#718096" fontSize={10} />
                  <YAxis stroke="#718096" fontSize={10} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#101827', borderColor: '#25344B', fontSize: '11px' }}
                  />
                  <Bar dataKey="volumeEth" name="Volume (ETH)" fill="#21C7D9" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>

        <article className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-mono text-[10px] text-[#718096] uppercase">ANALYTICS 02</div>
              <h3 className="text-sm font-semibold text-[#F3F6FC]">Incoming vs Outgoing Cadence</h3>
            </div>
            <StatusPill tone={analyticsData.length > 0 ? 'blue' : 'muted'}>
              {analyticsData.length > 0 ? 'ACTIVE' : 'AWAITING DATA'}
            </StatusPill>
          </div>
          {analyticsData.length === 0 ? (
            <div className="mt-4 flex h-[180px] flex-col items-center justify-center text-xs text-[#718096]">
              <Database className="mb-2 h-5 w-5" />
              Awaiting transaction records
            </div>
          ) : (
            <div className="mt-4 h-[180px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analyticsData}>
                  <CartesianGrid stroke="#1B2940" strokeDasharray="3 3" />
                  <XAxis dataKey="day" stroke="#718096" fontSize={10} />
                  <YAxis stroke="#718096" fontSize={10} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#101827', borderColor: '#25344B', fontSize: '11px' }}
                  />
                  <Bar dataKey="incoming" name="Incoming" fill="#3978F6" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="outgoing" name="Outgoing" fill="#F05267" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>
      </section>
    </div>
  )
}

export default function TransactionsPage() {
  return (
    <Suspense fallback={<LoadingSkeleton rows={6} />}>
      <TransactionsContent />
    </Suspense>
  )
}