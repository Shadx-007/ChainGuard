'use client'

import { useState } from 'react'
import type { ModelEvaluationMetric } from '@/types/api'

export function ConfusionMatrix({ model }: { model: ModelEvaluationMetric }) {
  const [hovered, setHovered] = useState<'tn' | 'fp' | 'fn' | 'tp' | null>(null)
  const cm = model.confusionMatrix

  const total = cm ? cm.tn + cm.fp + cm.fn + cm.tp : 0
  const cellNote = {
    tn: 'True Negatives: Benign wallets correctly classified as non-phishing.',
    fp: 'False Positives: Benign wallets flagged as phishing-associated (analyst burden).',
    fn: 'False Negatives: Phishing wallets missed by the decision threshold.',
    tp: 'True Positives: Phishing wallets correctly detected.',
  }

  return (
    <article className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
            CLASSIFICATION MATRIX
          </div>
          <h2 className="mt-0.5 text-sm font-semibold text-[#F3F6FC]">Confusion matrix</h2>
        </div>
        <span className="font-mono text-[10px] text-[#718096]">
          {model.available ? model.modelName : `${model.modelName} · Not run`}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-3 border border-[#25344B] text-center text-xs">
        <div className="border-r border-b border-[#25344B] bg-[#0B1220] p-2.5 text-[10px] text-[#718096]">
          Actual \ Pred
        </div>
        <div className="border-r border-b border-[#25344B] bg-[#0B1220] p-2.5 font-mono text-[10px] text-[#A0AEC0]">
          Pred: Negative
        </div>
        <div className="border-b border-[#25344B] bg-[#0B1220] p-2.5 font-mono text-[10px] text-[#A0AEC0]">
          Pred: Positive
        </div>

        <div className="flex items-center justify-center border-r border-b border-[#25344B] bg-[#0B1220] p-3 font-mono text-[10px] text-[#A0AEC0]">
          Actual: Negative
        </div>
        <button
          type="button"
          onMouseEnter={() => setHovered('tn')}
          onMouseLeave={() => setHovered(null)}
          className="border-r border-b border-[#25344B] bg-[#10251F]/50 p-3 text-center transition-colors hover:bg-[#10251F]"
        >
          <div className="font-mono text-base font-semibold text-[#22C58B]">
            {cm ? cm.tn.toLocaleString() : '—'}
          </div>
          <div className="text-[10px] text-[#A0AEC0]">
            TN {cm && total > 0 ? `(${((cm.tn / total) * 100).toFixed(1)}%)` : ''}
          </div>
        </button>
        <button
          type="button"
          onMouseEnter={() => setHovered('fp')}
          onMouseLeave={() => setHovered(null)}
          className="border-b border-[#25344B] bg-[#241E14]/50 p-3 text-center transition-colors hover:bg-[#241E14]"
        >
          <div className="font-mono text-base font-semibold text-[#F5A623]">
            {cm ? cm.fp.toLocaleString() : '—'}
          </div>
          <div className="text-[10px] text-[#A0AEC0]">
            FP {cm && total > 0 ? `(${((cm.fp / total) * 100).toFixed(1)}%)` : ''}
          </div>
        </button>

        <div className="flex items-center justify-center border-r border-[#25344B] bg-[#0B1220] p-3 font-mono text-[10px] text-[#A0AEC0]">
          Actual: Positive
        </div>
        <button
          type="button"
          onMouseEnter={() => setHovered('fn')}
          onMouseLeave={() => setHovered(null)}
          className="border-r border-[#25344B] bg-[#28171E]/50 p-3 text-center transition-colors hover:bg-[#28171E]"
        >
          <div className="font-mono text-base font-semibold text-[#F05267]">
            {cm ? cm.fn.toLocaleString() : '—'}
          </div>
          <div className="text-[10px] text-[#A0AEC0]">
            FN {cm && total > 0 ? `(${((cm.fn / total) * 100).toFixed(1)}%)` : ''}
          </div>
        </button>
        <button
          type="button"
          onMouseEnter={() => setHovered('tp')}
          onMouseLeave={() => setHovered(null)}
          className="bg-[#121F39]/70 p-3 text-center transition-colors hover:bg-[#121F39]"
        >
          <div className="font-mono text-base font-semibold text-[#3978F6]">
            {cm ? cm.tp.toLocaleString() : '—'}
          </div>
          <div className="text-[10px] text-[#A0AEC0]">
            TP {cm && total > 0 ? `(${((cm.tp / total) * 100).toFixed(1)}%)` : ''}
          </div>
        </button>
      </div>

      <p className="mt-3 text-[11px] text-[#A0AEC0]">
        {hovered
          ? cellNote[hovered]
          : 'Hover over any quadrant to inspect error definitions. Values populate from held-out evaluation runs.'}
      </p>
    </article>
  )
}