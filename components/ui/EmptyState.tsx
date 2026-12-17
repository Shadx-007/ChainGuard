import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex min-h-[200px] flex-col items-center justify-center rounded border border-[#25344B] bg-[#101827] px-6 py-10 text-center">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded border border-[#25344B] bg-[#142033] text-[#718096]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-medium text-[#F3F6FC]">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#A0AEC0]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}