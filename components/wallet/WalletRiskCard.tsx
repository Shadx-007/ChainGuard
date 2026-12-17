import { AlertOctagon, CircleHelp, ShieldAlert, ShieldCheck } from 'lucide-react'
import { StatusPill } from '@/components/ui/StatusPill'
import type { WalletAnalysisResponse } from '@/types/api'

export function WalletRiskCard({ analysis }: { analysis: WalletAnalysisResponse }) {
  const outcomeMeta = {
    'phishing-associated': {
      title: 'Phishing-associated',
      subtitle:
        analysis.historicalLabel?.matched
          ? `Matched in ${analysis.historicalLabel.sourceDataset}`
          : 'Elevated graph & behavioural phishing signal',
      icon: ShieldAlert,
      border: 'border-[#63303A]',
      bg: 'bg-[#28171E]/60',
      text: 'text-[#F05267]',
      tone: 'red' as const,
    },
    'no-known-association': {
      title: 'No known phishing association detected',
      subtitle: 'No verified threat label or threshold breach observed',
      icon: ShieldCheck,
      border: 'border-[#245849]',
      bg: 'bg-[#10251F]/60',
      text: 'text-[#22C58B]',
      tone: 'green' as const,
    },
    'insufficient-data': {
      title: 'Insufficient data / inconclusive',
      subtitle: 'Cannot classify without live on-chain history and deployed model',
      icon: CircleHelp,
      border: 'border-[#5D4927]',
      bg: 'bg-[#241E14]/50',
      text: 'text-[#F5A623]',
      tone: 'amber' as const,
    },
  }[analysis.outcome]

  const Icon = outcomeMeta.icon

  return (
    <section className="flex flex-col justify-between rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
            RISK CLASSIFICATION
          </span>
          <StatusPill tone={outcomeMeta.tone}>{analysis.riskCategory}</StatusPill>
        </div>

        <div className={`mt-3 flex items-center gap-3 rounded border ${outcomeMeta.border} ${outcomeMeta.bg} p-3`}>
          <div className={`grid h-10 w-10 shrink-0 place-items-center rounded border ${outcomeMeta.border} bg-[#080D18]`}>
            <Icon className={`h-5 w-5 ${outcomeMeta.text}`} />
          </div>
          <div className="min-w-0">
            <div className={`text-base font-semibold ${outcomeMeta.text}`}>{outcomeMeta.title}</div>
            <div className="text-[11px] text-[#A0AEC0]">{outcomeMeta.subtitle}</div>
          </div>
        </div>

        {analysis.historicalLabel?.matched && (
          <div className="mt-3 rounded border border-[#25344B] bg-[#142033] p-2.5 text-[11px]">
            <div className="font-mono text-[10px] text-[#21C7D9] uppercase">
              VERIFIED HISTORICAL LABEL
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[#F3F6FC]">
              <span>
                Tag: <strong className="font-mono">{analysis.historicalLabel.tag ?? 'N/A'}</strong>
              </span>
              <span>
                Label: <strong className="font-mono">{analysis.historicalLabel.label}</strong>
              </span>
              {analysis.historicalLabel.isContract !== null && (
                <span>
                  Type:{' '}
                  <strong className="font-mono">
                    {analysis.historicalLabel.isContract ? 'Smart Contract' : 'EOA'}
                  </strong>
                </span>
              )}
            </div>
            <div className="mt-1 text-[10px] text-[#718096]">{analysis.historicalLabel.citation}</div>
          </div>
        )}
      </div>

      <div className="mt-4 space-y-2 border-t border-[#1B2940] pt-3 text-xs">
        <div className="flex justify-between">
          <span className="text-[#A0AEC0]">Model-predicted probability</span>
          <strong className="font-mono text-[#F3F6FC]">
            {analysis.predictedProbability !== null
              ? `${(analysis.predictedProbability * 100).toFixed(1)}%`
              : '—'}
          </strong>
        </div>
        <div className="flex justify-between">
          <span className="text-[#A0AEC0]">Configured decision threshold</span>
          <strong className="font-mono text-[#F3F6FC]">
            {analysis.decisionThreshold !== null
              ? `${(analysis.decisionThreshold * 100).toFixed(0)}%`
              : '—'}
          </strong>
        </div>
        <div className="flex justify-between">
          <span className="text-[#A0AEC0]">Model version</span>
          <strong className="font-mono text-[11px] text-[#A0AEC0]">{analysis.modelVersion}</strong>
        </div>
        <div className="flex justify-between">
          <span className="text-[#A0AEC0]">Analysis timestamp</span>
          <strong className="font-mono text-[11px] text-[#A0AEC0]">
            {analysis.analysisTimestamp.slice(0, 19).replace('T', ' ')} UTC
          </strong>
        </div>
        <div className="flex justify-between gap-3">
          <span className="shrink-0 text-[#A0AEC0]">Data coverage</span>
          <strong className="text-right font-mono text-[11px] text-[#A0AEC0]">
            {analysis.dataCoverage}
          </strong>
        </div>
      </div>

      <div className="mt-3 flex items-start gap-2 rounded border border-[#25344B] bg-[#080D18] p-2.5 text-[11px] text-[#A0AEC0]">
        <AlertOctagon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F5A623]" />
        <span>
          Decision-support signal only: an automated score never proves controller identity or malicious intent without corroborating evidence.
        </span>
      </div>
    </section>
  )
}