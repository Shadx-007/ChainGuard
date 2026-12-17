import type { WalletFeatureContribution } from '@/types/api'

export function WalletFeatureTable({ features }: { features: WalletFeatureContribution[] }) {
  if (features.length === 0) return null
  return (
    <section className="rounded-[4px] border border-[#25344B] bg-[#101827]">
      <div className="border-b border-[#1B2940] px-4 py-3">
        <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
          EXTRACTED FEATURE VECTOR
        </div>
        <h3 className="mt-0.5 text-sm font-semibold text-[#F3F6FC]">
          Graph, transaction, and temporal metrics
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#25344B] bg-[#0B1220] font-mono text-[10px] text-[#718096] uppercase">
              <th className="px-4 py-2.5">Feature</th>
              <th className="px-4 py-2.5">Family</th>
              <th className="px-4 py-2.5">Observed Value</th>
              <th className="px-4 py-2.5">Signal</th>
              <th className="px-4 py-2.5">Analytical Definition</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1B2940]">
            {features.map((f) => (
              <tr key={f.key} className="hover:bg-[#142033]/50">
                <td className="px-4 py-2.5 font-medium text-[#F3F6FC]">{f.label}</td>
                <td className="px-4 py-2.5 font-mono text-[11px] text-[#21C7D9] uppercase">
                  {f.family}
                </td>
                <td className="px-4 py-2.5 font-mono text-[#F3F6FC]">{f.formattedValue}</td>
                <td className="px-4 py-2.5 font-mono text-[11px]">
                  <span
                    className={
                      f.direction === 'risk-increasing'
                        ? 'text-[#F05267]'
                        : f.direction === 'risk-mitigating'
                          ? 'text-[#22C58B]'
                          : 'text-[#A0AEC0]'
                    }
                  >
                    {f.direction}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-[#A0AEC0]">{f.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}