'use client'

import { Download, FileJson, Maximize2, RotateCcw, Search, SlidersHorizontal } from 'lucide-react'

export type GraphLayoutMode = 'cose' | 'breadthfirst' | 'circle'

export function GraphToolbar({
  searchQuery,
  onSearchChange,
  minEth,
  onMinEthChange,
  timeFilter,
  onTimeFilterChange,
  layout,
  onLayoutChange,
  onFit,
  onReset,
  onExportPng,
  onExportSvg,
  onDownloadJson,
}: {
  searchQuery: string
  onSearchChange: (v: string) => void
  minEth: string
  onMinEthChange: (v: string) => void
  timeFilter: string
  onTimeFilterChange: (v: string) => void
  layout: GraphLayoutMode
  onLayoutChange: (v: GraphLayoutMode) => void
  onFit: () => void
  onReset: () => void
  onExportPng: () => void
  onExportSvg: () => void
  onDownloadJson: () => void
}) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded border border-[#25344B] bg-[#101827] px-2.5 py-1.5">
        <Search className="h-3.5 w-3.5 shrink-0 text-[#718096]" />
        <input
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search wallet address or tag in graph..."
          aria-label="Search wallet in graph"
          className="w-full bg-transparent font-mono text-xs text-[#F3F6FC] outline-none placeholder:font-sans placeholder:text-[#718096]"
        />
      </div>

      <label className="flex items-center gap-1.5 rounded border border-[#25344B] bg-[#101827] px-2.5 py-1.5 text-xs text-[#A0AEC0]">
        <SlidersHorizontal className="h-3.5 w-3.5 text-[#718096]" />
        <span>Min ETH</span>
        <input
          type="number"
          min="0"
          step="0.5"
          value={minEth}
          onChange={(e) => onMinEthChange(e.target.value)}
          className="w-14 bg-transparent font-mono text-xs text-[#F3F6FC] outline-none"
        />
      </label>

      <select
        aria-label="Filter by time range"
        value={timeFilter}
        onChange={(e) => onTimeFilterChange(e.target.value)}
        className="rounded border border-[#25344B] bg-[#101827] px-2.5 py-1.5 text-xs text-[#F3F6FC]"
      >
        <option value="all">All observed dates</option>
        <option value="recent-7d">Latest 7 days of window</option>
        <option value="early">Early window</option>
      </select>

      <select
        aria-label="Graph layout"
        value={layout}
        onChange={(e) => onLayoutChange(e.target.value as GraphLayoutMode)}
        className="rounded border border-[#25344B] bg-[#101827] px-2.5 py-1.5 text-xs text-[#F3F6FC]"
      >
        <option value="cose">Force-directed</option>
        <option value="breadthfirst">Hierarchical</option>
        <option value="circle">Circular</option>
      </select>

      <button
        type="button"
        onClick={onFit}
        className="inline-flex items-center gap-1.5 rounded border border-[#25344B] bg-[#101827] px-2.5 py-1.5 text-xs text-[#A0AEC0] hover:bg-[#142033] hover:text-[#F3F6FC]"
      >
        <Maximize2 className="h-3.5 w-3.5" /> Fit
      </button>
      <button
        type="button"
        onClick={onReset}
        className="inline-flex items-center gap-1.5 rounded border border-[#25344B] bg-[#101827] px-2.5 py-1.5 text-xs text-[#A0AEC0] hover:bg-[#142033] hover:text-[#F3F6FC]"
      >
        <RotateCcw className="h-3.5 w-3.5" /> Reset
      </button>
      <button
        type="button"
        onClick={onExportPng}
        className="inline-flex items-center gap-1.5 rounded border border-[#25344B] bg-[#101827] px-2.5 py-1.5 text-xs text-[#A0AEC0] hover:bg-[#142033] hover:text-[#F3F6FC]"
      >
        <Download className="h-3.5 w-3.5" /> PNG
      </button>
      <button
        type="button"
        onClick={onExportSvg}
        className="inline-flex items-center gap-1.5 rounded border border-[#25344B] bg-[#101827] px-2.5 py-1.5 text-xs text-[#A0AEC0] hover:bg-[#142033] hover:text-[#F3F6FC]"
      >
        <Download className="h-3.5 w-3.5" /> SVG
      </button>
      <button
        type="button"
        onClick={onDownloadJson}
        className="inline-flex items-center gap-1.5 rounded border border-[#25344B] bg-[#101827] px-2.5 py-1.5 text-xs text-[#A0AEC0] hover:bg-[#142033] hover:text-[#F3F6FC]"
      >
        <FileJson className="h-3.5 w-3.5" /> JSON
      </button>
    </div>
  )
}