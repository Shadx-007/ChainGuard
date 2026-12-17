import { cn } from '@/lib/utils'

export function LoadingSkeleton({
  rows = 3,
  className,
}: {
  rows?: number
  className?: string
}) {
  return (
    <div
      className={cn('space-y-3 rounded border border-[#25344B] bg-[#101827] p-4', className)}
      aria-busy="true"
      aria-label="Loading content"
    >
      <div className="h-3 w-32 animate-pulse rounded bg-[#1B2940]" />
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-8 animate-pulse rounded bg-[#142033]"
          style={{ width: `${100 - i * 8}%` }}
        />
      ))}
    </div>
  )
}