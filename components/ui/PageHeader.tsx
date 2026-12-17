import type { ReactNode } from 'react'

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[#1B2940] pb-4 md:flex-row md:items-end">
      <div>
        <div className="mb-1.5 font-mono text-[10px] tracking-[0.14em] text-[#718096] uppercase">
          {eyebrow}
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-[#F3F6FC] sm:text-2xl">
          {title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#A0AEC0] sm:text-[13px]">
          {description}
        </p>
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </div>
  )
}