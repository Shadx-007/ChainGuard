import type { ExperimentRecord } from '@/types/api'
import { FlaskConical } from 'lucide-react'

export function ExperimentTable({ experiments }: { experiments: ExperimentRecord[] }) {
  return (
    <div className="overflow-hidden rounded-[4px] border border-[#25344B] bg-[#101827]">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#25344B] bg-[#0B1220] font-mono text-[10px] text-[#718096] uppercase">
              <th className="px-4 py-2.5">Experiment</th>
              <th className="px-4 py-2.5">Model</th>
              <th className="px-4 py-2.5">Feature Set</th>
              <th className="px-4 py-2.5">Split</th>
              <th className="px-4 py-2.5">Dataset</th>
              <th className="px-4 py-2.5">F1</th>
              <th className="px-4 py-2.5">ROC-AUC</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1B2940]">
            {experiments.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-[#A0AEC0]">
                  <FlaskConical className="mx-auto mb-2 h-5 w-5 text-[#718096]" />
                  No saved experiments yet. Create a reproducible run configuration to track splits and hyperparameters.
                </td>
              </tr>
            ) : (
              experiments.map((exp) => (
                <tr key={exp.id} className="hover:bg-[#142033]/50">
                  <td className="px-4 py-2.5 font-medium text-[#F3F6FC]">{exp.name}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-[#A0AEC0]">{exp.modelKey}</td>
                  <td className="px-4 py-2.5 text-[#A0AEC0]">{exp.featureSet}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-[#21C7D9]">{exp.splitStrategy}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-[#A0AEC0]">{exp.datasetVersion}</td>
                  <td className="px-4 py-2.5 font-mono text-[#F3F6FC]">
                    {exp.f1Score !== null ? exp.f1Score.toFixed(4) : '—'}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[#F3F6FC]">
                    {exp.rocAuc !== null ? exp.rocAuc.toFixed(4) : '—'}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[10px] text-[#F5A623] uppercase">
                    {exp.status}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}