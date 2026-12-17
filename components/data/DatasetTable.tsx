'use client'

import Link from 'next/link'
import { ExternalLink, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { DatasetPreviewRow } from '@/types/api'

export function DatasetTable({ rows }: { rows: DatasetPreviewRow[] }) {
  const [filter, setFilter] = useState('')
  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase()
    if (!q) return rows.slice(0, 25)
    return rows
      .filter(
        (r) =>
          r.address.toLowerCase().includes(q) ||
          r.tag.toLowerCase().includes(q) ||
          r.label.toLowerCase().includes(q),
      )
      .slice(0, 25)
  }, [filter, rows])

  return (
    <section className="rounded-[4px] border border-[#25344B] bg-[#101827]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#25344B] px-4 py-3">
        <div>
          <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
            DATASET SAMPLE PREVIEW
          </div>
          <h3 className="mt-0.5 text-sm font-semibold text-[#F3F6FC]">
            Indexed address label records (click any address to investigate)
          </h3>
        </div>
        <div className="flex items-center gap-2 rounded border border-[#25344B] bg-[#080D18] px-2.5 py-1.5">
          <Search className="h-3.5 w-3.5 text-[#718096]" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter address or tag..."
            className="w-48 bg-transparent font-mono text-xs text-[#F3F6FC] outline-none placeholder:font-sans placeholder:text-[#718096]"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#25344B] bg-[#0B1220] font-mono text-[10px] text-[#718096] uppercase">
              <th className="px-4 py-2.5">Address</th>
              <th className="px-4 py-2.5">Tag</th>
              <th className="px-4 py-2.5">Label</th>
              <th className="px-4 py-2.5">Type</th>
              <th className="px-4 py-2.5">Source File</th>
              <th className="px-4 py-2.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1B2940]">
            {filtered.map((r, i) => (
              <tr key={`${r.address}-${i}`} className="hover:bg-[#142033]/50">
                <td className="px-4 py-2 font-mono text-[11px] text-[#F3F6FC]">{r.address}</td>
                <td className="px-4 py-2 font-mono text-[11px] text-[#F05267]">{r.tag}</td>
                <td className="px-4 py-2 font-mono text-[11px] text-[#A0AEC0]">{r.label}</td>
                <td className="px-4 py-2 font-mono text-[11px] text-[#A0AEC0]">{r.isContract}</td>
                <td className="px-4 py-2 text-[11px] text-[#718096]">{r.source}</td>
                <td className="px-4 py-2">
                  <Link
                    href={`/investigate?address=${encodeURIComponent(r.address)}`}
                    className="inline-flex items-center gap-1 text-[11px] text-[#3978F6] hover:underline"
                  >
                    Investigate <ExternalLink className="h-3 w-3" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}