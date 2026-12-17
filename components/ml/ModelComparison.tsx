'use client'

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { StatusPill } from '@/components/ui/StatusPill'
import type { ModelEvaluationMetric } from '@/types/api'

export function ModelComparison({
  selected,
  allModels,
}: {
  selected: ModelEvaluationMetric
  allModels: ModelEvaluationMetric[]
}) {
  const fmtPct = (v: number | null) => (v !== null ? `${(v * 100).toFixed(2)}%` : '—')

  const cards = [
    { label: 'Accuracy', value: fmtPct(selected.accuracy), note: 'Overall correctness (caveat: class imbalance)' },
    { label: 'Precision', value: fmtPct(selected.precision), note: 'TP / (TP + FP)' },
    { label: 'Recall', value: fmtPct(selected.recall), note: 'TP / (TP + FN)' },
    { label: 'F1-score', value: fmtPct(selected.f1Score), note: 'Harmonic mean of precision & recall' },
    { label: 'ROC-AUC', value: selected.rocAuc !== null ? selected.rocAuc.toFixed(4) : '—', note: 'Area under ROC curve' },
    { label: 'PR-AUC', value: selected.prAuc !== null ? selected.prAuc.toFixed(4) : '—', note: 'Area under precision-recall curve' },
    {
      label: 'Training time',
      value: selected.trainingTimeSec !== null ? `${selected.trainingTimeSec.toFixed(2)} s` : '—',
      note: 'Fit duration on train split',
    },
    {
      label: 'Inference time',
      value: selected.inferenceTimeMs !== null ? `${selected.inferenceTimeMs.toFixed(2)} ms` : '—',
      note: 'Mean latency per wallet',
    },
  ]

  const anyAvailable = allModels.some((m) => m.available)
  const comparisonData = allModels.map((m) => ({
    name: m.modelName.replace('Graph Convolutional Network (GCN)', 'GCN'),
    Precision: m.precision !== null ? Number((m.precision * 100).toFixed(1)) : 0,
    Recall: m.recall !== null ? Number((m.recall * 100).toFixed(1)) : 0,
    F1: m.f1Score !== null ? Number((m.f1Score * 100).toFixed(1)) : 0,
    ROCAUC: m.rocAuc !== null ? Number((m.rocAuc * 100).toFixed(1)) : 0,
  }))

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {cards.map((c) => (
          <article
            key={c.label}
            className="rounded-[4px] border border-[#25344B] bg-[#101827] p-3.5"
          >
            <div className="text-[11px] text-[#A0AEC0]">{c.label}</div>
            <div className="mt-1 font-mono text-xl font-medium text-[#F3F6FC]">{c.value}</div>
            <div className="mt-1 text-[10px] text-[#718096]">{c.note}</div>
          </article>
        ))}
      </div>

      {anyAvailable && (
        <div className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
                CROSS-MODEL BENCHMARK
              </div>
              <h3 className="text-sm font-semibold text-[#F3F6FC]">Model comparison (%)</h3>
            </div>
            <StatusPill tone="blue">EVALUATION ARTIFACT</StatusPill>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData}>
                <CartesianGrid stroke="#1B2940" strokeDasharray="3 3" />
                <XAxis dataKey="name" stroke="#A0AEC0" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="#718096" fontSize={10} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101827',
                    borderColor: '#25344B',
                    fontSize: '11px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Precision" fill="#3978F6" radius={[2, 2, 0, 0]} />
                <Bar dataKey="Recall" fill="#21C7D9" radius={[2, 2, 0, 0]} />
                <Bar dataKey="F1" fill="#22C58B" radius={[2, 2, 0, 0]} />
                <Bar dataKey="ROCAUC" name="ROC-AUC" fill="#8B5CF6" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  )
}