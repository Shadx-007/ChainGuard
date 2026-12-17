'use client'

import { useMemo, useState } from 'react'
import { flexRender, type SortingState } from '@tanstack/react-table'
import {
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  legacyCreateColumnHelper,
  useLegacyTable,
  type LegacyColumnDef,
} from '@tanstack/react-table/legacy'
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Database,
  ExternalLink,
} from 'lucide-react'
import { StatusPill } from '@/components/ui/StatusPill'
import { useAppContext } from '@/components/providers/app-providers'
import type { TransactionRecord } from '@/types/api'

const columnHelper = legacyCreateColumnHelper<TransactionRecord>()

export function TransactionTable({
  records,
  sourceLabel,
}: {
  records: TransactionRecord[]
  sourceLabel: string
}) {
  const { pushToast } = useAppContext()
  const [sorting, setSorting] = useState<SortingState>([])

  const copyText = (value: string, label: string) => {
    void navigator.clipboard?.writeText(value)
    pushToast({ title: `${label} copied`, description: value, tone: 'info' })
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = useMemo<LegacyColumnDef<TransactionRecord, any>[]>(
    () => [
      columnHelper.accessor('hash', {
        header: 'Transaction hash',
        cell: (info) => {
          const h = info.getValue()
          return (
            <div className="flex items-center gap-1.5 font-mono text-[11px]">
              <a
                href={`https://etherscan.io/tx/${h}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#85AAFF] hover:underline"
              >
                {h.slice(0, 10)}â€¦{h.slice(-6)}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )
        },
      }),
      columnHelper.accessor('from', {
        header: 'From',
        cell: (info) => {
          const addr = info.getValue()
          return (
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#F3F6FC]">
              <span>
                {addr.slice(0, 8)}â€¦{addr.slice(-6)}
              </span>
              <button
                type="button"
                onClick={() => copyText(addr, 'Sender address')}
                aria-label="Copy sender address"
                className="text-[#718096] hover:text-[#F3F6FC]"
              >
                <Copy className="h-3 w-3" />
              </button>
            </div>
          )
        },
      }),
      columnHelper.accessor('to', {
        header: 'To',
        cell: (info) => {
          const addr = info.getValue()
          return (
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#F3F6FC]">
              <span>
                {addr.slice(0, 8)}â€¦{addr.slice(-6)}
              </span>
              <button
                type="button"
                onClick={() => copyText(addr, 'Recipient address')}
                aria-label="Copy recipient address"
                className="text-[#718096] hover:text-[#F3F6FC]"
              >
                <Copy className="h-3 w-3" />
              </button>
            </div>
          )
        },
      }),
      columnHelper.accessor('valueEth', {
        header: 'Value (ETH)',
        cell: (info) => (
          <span className="font-mono text-[11px] text-[#F3F6FC]">
            {info.getValue().toFixed(4)}
          </span>
        ),
      }),
      columnHelper.accessor('timestamp', {
        header: 'Timestamp (UTC)',
        cell: (info) => (
          <span className="font-mono text-[11px] text-[#A0AEC0]">{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor('blockNumber', {
        header: 'Block',
        cell: (info) => (
          <span className="font-mono text-[11px] text-[#A0AEC0]">
            {info.getValue().toLocaleString()}
          </span>
        ),
      }),
      columnHelper.accessor('gasUsed', {
        header: 'Gas used',
        cell: (info) => (
          <span className="font-mono text-[11px] text-[#718096]">
            {info.getValue().toLocaleString()}
          </span>
        ),
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        cell: (info) => {
          const s = info.getValue()
          return (
            <StatusPill tone={s === 'success' ? 'green' : s === 'failed' ? 'red' : 'amber'}>
              {s}
            </StatusPill>
          )
        },
      }),
    ],
    [],
  )

  const table = useLegacyTable({
    data: records,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageIndex: 0, pageSize: 8 } },
  })

  return (
    <div className="overflow-hidden rounded-[4px] border border-[#25344B] bg-[#101827]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#25344B] px-4 py-3">
        <div className="text-xs font-medium text-[#F3F6FC]">
          Transaction ledger{' '}
          <span className="font-normal text-[#718096]">Â· {records.length} matching records</span>
        </div>
        <StatusPill
          tone={
            sourceLabel.includes('LIVE')
              ? 'green'
              : sourceLabel.includes('HISTORICAL')
                ? 'blue'
                : records.length > 0
                  ? 'amber'
                  : 'muted'
          }
        >
          {sourceLabel}
        </StatusPill>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left whitespace-nowrap">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-[#25344B] bg-[#0B1220]">
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-4 py-2.5 font-mono text-[10px] font-medium text-[#718096] uppercase"
                  >
                    {header.isPlaceholder ? null : (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex items-center gap-1 hover:text-[#F3F6FC]"
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        <ArrowUpDown className="h-3 w-3 opacity-60" />
                      </button>
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-[#1B2940]">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center">
                  <Database className="mx-auto mb-2 h-6 w-6 text-[#46617F]" />
                  <div className="text-xs font-medium text-[#F3F6FC]">No transaction records</div>
                  <div className="mt-1 text-[11px] text-[#718096]">
                    Connect the FastAPI + Etherscan V2 backend or enable the illustrative sample ledger.
                  </div>
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="hover:bg-[#142033]/60">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-2.5 text-xs">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t border-[#25344B] px-4 py-2.5 text-[11px] text-[#718096]">
        <span>
          Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
            aria-label="Previous page"
            className="grid h-7 w-7 place-items-center rounded border border-[#25344B] bg-[#0B1220] text-[#A0AEC0] disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
            aria-label="Next page"
            className="grid h-7 w-7 place-items-center rounded border border-[#25344B] bg-[#0B1220] text-[#A0AEC0] disabled:opacity-40"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}