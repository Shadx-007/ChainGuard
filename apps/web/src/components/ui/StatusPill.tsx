import { cn } from '@/lib/utils'

export type StatusTone = 'muted' | 'green' | 'amber' | 'red' | 'blue' | 'purple' | 'cyan'

const toneMap: Record<StatusTone, string> = {
  muted: 'border-[#25344B] bg-[#142033] text-[#A0AEC0]',
  green: 'border-[#245849] bg-[#10251F] text-[#22C58B]',
  amber: 'border-[#5D4927] bg-[#241E14] text-[#F5A623]',
  red: 'border-[#63303A] bg-[#28171E] text-[#F05267]',
  blue: 'border-[#2B4779] bg-[#121F39] text-[#85AAFF]',
  purple: 'border-[#49396E] bg-[#211C32] text-[#B59AF4]',
  cyan: 'border-[#234452] bg-[#102631] text-[#21C7D9]',
}

const dotMap: Record<StatusTone, string> = {
  muted: 'bg-[#718096]',
  green: 'bg-[#22C58B]',
  amber: 'bg-[#F5A623]',
  red: 'bg-[#F05267]',
  blue: 'bg-[#3978F6]',
  purple: 'bg-[#8B5CF6]',
  cyan: 'bg-[#21C7D9]',
}

export function StatusPill({
  children,
  tone = 'muted',
  className,
}: {
  children: React.ReactNode
  tone?: StatusTone
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-[3px] border px-2 py-0.5 font-mono text-[10px] font-medium tracking-wider uppercase',
        toneMap[tone],
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', dotMap[tone])} />
      {children}
    </span>
  )
}