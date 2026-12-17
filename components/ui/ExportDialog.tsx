'use client'

import { useState } from 'react'
import { Download, FileCode2, FileText, X } from 'lucide-react'
import { useAppContext } from '@/components/providers/app-providers'

export function ExportDialog({
  open,
  title,
  subject,
  provenanceNote,
  jsonPayload,
  markdownText,
  onClose,
  onRecordExport,
}: {
  open: boolean
  title: string
  subject: string
  provenanceNote: string
  jsonPayload: unknown
  markdownText: string
  onClose: () => void
  onRecordExport?: (format: 'JSON' | 'Markdown') => void
}) {
  const { pushToast } = useAppContext()
  const [format, setFormat] = useState<'JSON' | 'Markdown'>('JSON')

  if (!open) return null

  const triggerDownload = () => {
    const content =
      format === 'JSON' ? JSON.stringify(jsonPayload, null, 2) : markdownText
    const mime = format === 'JSON' ? 'application/json' : 'text/markdown'
    const ext = format === 'JSON' ? 'json' : 'md'
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `chainguard-${subject.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${ext}`
    link.click()
    URL.revokeObjectURL(url)
    onRecordExport?.(format)
    pushToast({
      title: `Report exported (${format})`,
      description: `Provenance preserved: ${provenanceNote}`,
      tone: 'success',
    })
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-center bg-[#040811]/80 p-4"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-title"
        className="w-full max-w-lg rounded border border-[#25344B] bg-[#101827] p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
              PROVENANCE-PRESERVING EXPORT
            </div>
            <h2 id="export-title" className="mt-1 text-sm font-semibold text-[#F3F6FC]">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="text-[#718096] hover:text-[#F3F6FC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 rounded border border-[#25344B] bg-[#080D18] p-3 text-[11px] text-[#A0AEC0]">
          <strong className="text-[#F3F6FC]">Subject:</strong>{' '}
          <span className="font-mono">{subject}</span>
          <div className="mt-1">
            <strong className="text-[#F3F6FC]">Data Provenance:</strong> {provenanceNote}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setFormat('JSON')}
            className={`flex items-center gap-2 rounded border p-3 text-left text-xs ${
              format === 'JSON'
                ? 'border-[#3978F6] bg-[#14233B] text-[#F3F6FC]'
                : 'border-[#25344B] bg-[#142033] text-[#A0AEC0]'
            }`}
          >
            <FileCode2 className="h-4 w-4 text-[#21C7D9]" />
            <div>
              <div className="font-medium">Structured JSON</div>
              <div className="text-[10px] text-[#718096]">Machine-readable schema</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setFormat('Markdown')}
            className={`flex items-center gap-2 rounded border p-3 text-left text-xs ${
              format === 'Markdown'
                ? 'border-[#3978F6] bg-[#14233B] text-[#F3F6FC]'
                : 'border-[#25344B] bg-[#142033] text-[#A0AEC0]'
            }`}
          >
            <FileText className="h-4 w-4 text-[#8B5CF6]" />
            <div>
              <div className="font-medium">Research Markdown</div>
              <div className="text-[10px] text-[#718096]">Report with citations</div>
            </div>
          </button>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#25344B] bg-[#142033] px-3 py-1.5 text-xs text-[#A0AEC0] hover:text-[#F3F6FC]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={triggerDownload}
            className="inline-flex items-center gap-1.5 rounded bg-[#3978F6] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#2b66df]"
          >
            <Download className="h-3.5 w-3.5" /> Download {format}
          </button>
        </div>
      </div>
    </div>
  )
}