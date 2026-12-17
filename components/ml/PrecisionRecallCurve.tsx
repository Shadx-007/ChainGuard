'use client'

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Activity } from 'lucide-react'
import type { ModelEvaluationMetric } from '@/types/api'

export function PrecisionRecallCurve({ model }: { model: ModelEvaluationMetric }) {
  const hasCurve = model.prCurve.length > 0

  return (
    <article className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
            IMBALANCE-AWARE CURVE
          </div>
          <h2 className="mt-0.5 text-sm font-semibold text-[#F3F6FC]">Precision–Recall curve</h2>
        </div>
        <span className="font-mono text-xs text-[#21C7D9]">
          PR-AUC: {model.prAuc !== null ? model.prAuc.toFixed(4) : '—'}
        </span>
      </div>

      {!hasCurve ? (
        <div className="mt-4 flex h-[200px] flex-col items-center justify-center rounded border border-[#1B2940] bg-[#080D18] text-center">
          <Activity className="mb-2 h-5 w-5 text-[#46617F]" />
          <div className="text-xs font-medium text-[#A0AEC0]">No Precision–Recall curve available</div>
          <div className="mt-1 text-[11px] text-[#718096]">
            PR-AUC is critical under Ethereum class imbalance; awaiting test evaluation.
          </div>
        </div>
      ) : (
        <div className="mt-4 h-[200px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={model.prCurve}>
              <CartesianGrid stroke="#1B2940" strokeDasharray="3 3" />
              <XAxis dataKey="recall" type="number" domain={[0, 1]} stroke="#718096" fontSize={10} />
              <YAxis domain={[0, 1]} stroke="#718096" fontSize={10} />
              <Tooltip
                contentStyle={{ backgroundColor: '#101827', borderColor: '#25344B', fontSize: '11px' }}
              />
              <Line
                type="monotone"
                dataKey="precision"
                name="Precision"
                stroke="#21C7D9"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </article>
  )
}