'use client'

import { AlertTriangle, X } from 'lucide-react'

export function ConfirmationDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = false,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  destructive?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-center bg-[#040811]/80 p-4"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel()
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="w-full max-w-md rounded border border-[#25344B] bg-[#101827] p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle
              className={`h-4 w-4 ${destructive ? 'text-[#F05267]' : 'text-[#F5A623]'}`}
            />
            <h2 id="confirm-title" className="text-sm font-semibold text-[#F3F6FC]">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="text-[#718096] hover:text-[#F3F6FC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2.5 text-xs leading-relaxed text-[#A0AEC0]">{description}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded border border-[#25344B] bg-[#142033] px-3 py-1.5 text-xs text-[#F3F6FC] hover:bg-[#1B2940]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded px-3 py-1.5 text-xs font-medium text-white ${
              destructive
                ? 'bg-[#F05267] hover:bg-[#d94357]'
                : 'bg-[#3978F6] hover:bg-[#2b66df]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}