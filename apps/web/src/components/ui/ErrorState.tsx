import { AlertTriangle, RefreshCw } from 'lucide-react'

export function ErrorState({
  title = 'Service Error',
  message,
  code,
  onRetry,
}: {
  title?: string
  message: string
  code?: string
  onRetry?: () => void
}) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded border border-[#63303A] bg-[#28171E]/60 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F05267]" />
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#F3F6FC]">{title}</span>
            {code && (
              <span className="rounded bg-[#1B2940] px-1.5 py-0.5 font-mono text-[10px] text-[#A0AEC0]">
                {code}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[#F3F6FC]/85">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded border border-[#25344B] bg-[#101827] px-3 py-1.5 text-xs font-medium text-[#F3F6FC] hover:bg-[#1B2940]"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </button>
      )}
    </div>
  )
}