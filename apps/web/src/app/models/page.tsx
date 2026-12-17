'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Clock3, Download, FlaskConical, LockKeyhole, Plus } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatusPill } from '@/components/ui/StatusPill'
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton'
import { ModelComparison } from '@/components/ml/ModelComparison'
import { ConfusionMatrix } from '@/components/ml/ConfusionMatrix'
import { RocCurve } from '@/components/ml/RocCurve'
import { PrecisionRecallCurve } from '@/components/ml/PrecisionRecallCurve'
import { FeatureImportanceChart } from '@/components/ml/FeatureImportanceChart'
import { ExperimentTable } from '@/components/ml/ExperimentTable'
import { apiClient } from '@/lib/api/client'
import { EMPTY_MODEL_TEMPLATES } from '@/lib/data/demo-samples'
import { useAuth } from '@/lib/auth/auth-context'
import { useAppContext } from '@/components/providers/app-providers'
import type { ModelKey, ModelsEvaluationResponse } from '@/types/api'

export default function ModelsPage() {
  const router = useRouter()
  const { isAuthenticated, experiments, saveExperiment } = useAuth()
  const { pushToast } = useAppContext()

  const [data, setData] = useState<ModelsEvaluationResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedKey, setSelectedKey] = useState<ModelKey>('random_forest')
  const [splitTab, setSplitTab] = useState<'time' | 'random'>('time')
  const [expName, setExpName] = useState('')
  const [expFeatureSet, setExpFeatureSet] = useState<
    'Transaction only' | 'Graph only' | 'Transaction + Graph' | 'Transaction + Graph + Temporal'
  >('Transaction + Graph + Temporal')

  useEffect(() => {
    void apiClient
      .getModelsEvaluation()
      .then(setData)
      .catch(() =>
        setData({
          source: 'unavailable',
          available: false,
          models: EMPTY_MODEL_TEMPLATES,
          note: 'MODEL RESULTS NOT YET AVAILABLE.',
        }),
      )
      .finally(() => setLoading(false))
  }, [])

  const models = data?.models ?? EMPTY_MODEL_TEMPLATES
  const selectedModel = useMemo(
    () => models.find((m) => m.modelKey === selectedKey) ?? models[0],
    [models, selectedKey],
  )

  const handleSaveExperiment = (e: React.FormEvent) => {
    e.preventDefault()
    if (!isAuthenticated) {
      pushToast({
        title: 'Sign in required',
        description: 'Saving experiment metadata requires researcher authentication.',
        tone: 'warning',
      })
      router.push('/login?next=/models')
      return
    }
    if (!expName.trim()) return
    saveExperiment({
      name: expName.trim(),
      modelKey: selectedKey,
      featureSet: expFeatureSet,
      splitStrategy: splitTab === 'time' ? 'Time-based split' : 'Random split',
      datasetVersion: 'forta-labelled-datasets-main',
      hyperparameters:
        selectedKey === 'random_forest'
          ? 'n_estimators=300, max_depth=16, class_weight=balanced'
          : selectedKey === 'xgboost'
            ? 'n_estimators=400, max_depth=6, lr=0.05, scale_pos_weight=auto'
            : '2-layer GCN, hidden_dim=64, dropout=0.3',
      status: selectedModel.available ? 'completed' : 'schema-draft',
      f1Score: selectedModel.f1Score,
      rocAuc: selectedModel.rocAuc,
    })
    setExpName('')
    pushToast({
      title: 'Experiment logged',
      description: 'Configuration saved to Workspace → Experiments.',
      tone: 'success',
    })
  }

  const exportExperiments = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      source: data?.source ?? 'unavailable',
      modelSelected: selectedModel.modelName,
      metricsAvailable: selectedModel.available,
      savedExperiments: experiments,
    }
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'chainguard-model-evaluation.json'
    a.click()
    URL.revokeObjectURL(url)
    pushToast({ title: 'Exported evaluation artifact JSON', tone: 'success' })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="ACADEMIC BENCHMARKING · RANDOM FOREST / XGBOOST / GCN"
        title="Machine Learning Model Evaluation"
        description="Compare supervised and graph-based classifiers across imbalance-aware metrics, confusion matrices, ablation studies, and temporal splits. No synthetic metrics are ever fabricated."
        action={
          <div className="flex items-center gap-2">
            <StatusPill tone={data?.available ? 'green' : 'amber'}>
              {data?.available ? 'EVALUATION ARTIFACTS LOADED' : 'MODEL RESULTS NOT YET AVAILABLE'}
            </StatusPill>
            <button
              type="button"
              onClick={exportExperiments}
              className="inline-flex items-center gap-1.5 rounded border border-[#25344B] bg-[#101827] px-3 py-1.5 text-xs text-[#F3F6FC] hover:border-[#3978F6]"
            >
              <Download className="h-3.5 w-3.5" /> Export
            </button>
          </div>
        }
      />

      {loading ? (
        <LoadingSkeleton rows={6} />
      ) : (
        <>
          {!data?.available && (
            <div
              role="status"
              className="flex items-start gap-3 rounded-[4px] border border-[#5D4927] bg-[#241E14]/70 p-4 text-xs text-[#F5A623]"
            >
              <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <strong className="block font-semibold">MODEL RESULTS NOT YET AVAILABLE</strong>
                <span className="mt-0.5 block text-[#F5A623]/85">
                  No trained model evaluation artifact has been returned by the FastAPI ML backend.
                  Metric cards, confusion matrices, ROC/PR curves, and feature importances are
                  intentionally withheld until an actual reproducible training run completes.
                </span>
              </div>
            </div>
          )}

          {/* Model Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5 rounded border border-[#25344B] bg-[#101827] p-1">
              {models.map((m) => (
                <button
                  key={m.modelKey}
                  type="button"
                  onClick={() => setSelectedKey(m.modelKey)}
                  className={`inline-flex items-center gap-2 rounded-[3px] px-3 py-1.5 text-xs font-medium transition-colors ${
                    selectedKey === m.modelKey
                      ? 'bg-[#3978F6] text-white'
                      : 'text-[#A0AEC0] hover:bg-[#142033] hover:text-[#F3F6FC]'
                  }`}
                >
                  <span>{m.modelName}</span>
                  {m.modelKey === 'gcn' && (
                    <span className="rounded bg-[#080D18]/60 px-1.5 py-0.5 font-mono text-[9px]">
                      OPTIONAL
                    </span>
                  )}
                </button>
              ))}
            </div>

            <span className="font-mono text-[11px] text-[#718096]">{selectedModel.statusLabel}</span>
          </div>

          <ModelComparison selected={selectedModel} allModels={models} />

          <div className="grid gap-4 lg:grid-cols-2">
            <ConfusionMatrix model={selectedModel} />
            <FeatureImportanceChart model={selectedModel} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <RocCurve model={selectedModel} />
            <PrecisionRecallCurve model={selectedModel} />
          </div>

          {/* Ablation Study & Temporal Evaluation */}
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
              <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
                ABLATION STUDY
              </div>
              <h2 className="mt-0.5 text-sm font-semibold text-[#F3F6FC]">
                Incremental feature group contribution
              </h2>
              <div className="mt-3 divide-y divide-[#1B2940] text-xs">
                {selectedModel.ablation.map((row) => (
                  <div key={row.variant} className="flex items-center justify-between py-2.5">
                    <span className="text-[#A0AEC0]">{row.variant}</span>
                    <div className="flex gap-4 font-mono text-[11px] text-[#F3F6FC]">
                      <span>F1: {row.f1Score !== null ? row.f1Score.toFixed(3) : '—'}</span>
                      <span>AUC: {row.rocAuc !== null ? row.rocAuc.toFixed(3) : '—'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
                    TEMPORAL VALIDATION
                  </div>
                  <h2 className="mt-0.5 text-sm font-semibold text-[#F3F6FC]">
                    Leakage-free evaluation split
                  </h2>
                </div>
                <div className="flex rounded border border-[#25344B] bg-[#080D18] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setSplitTab('time')}
                    className={`rounded px-2 py-1 ${
                      splitTab === 'time' ? 'bg-[#14233B] text-[#21C7D9]' : 'text-[#718096]'
                    }`}
                  >
                    Time-based
                  </button>
                  <button
                    type="button"
                    onClick={() => setSplitTab('random')}
                    className={`rounded px-2 py-1 ${
                      splitTab === 'random' ? 'bg-[#14233B] text-[#F5A623]' : 'text-[#718096]'
                    }`}
                  >
                    Random split
                  </button>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                {[
                  ['Training period', selectedModel.temporalEvaluation.trainingPeriod],
                  ['Validation period', selectedModel.temporalEvaluation.validationPeriod],
                  ['Testing period', selectedModel.temporalEvaluation.testingPeriod],
                  ['Dataset coverage', selectedModel.temporalEvaluation.datasetCoverage],
                ].map(([label, val]) => (
                  <div key={label} className="rounded border border-[#1B2940] bg-[#080D18] p-2.5">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#718096]">
                      <Clock3 className="h-3 w-3" /> {label}
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-[#F3F6FC]">{val}</div>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-[#A0AEC0]">
                {splitTab === 'time'
                  ? 'Time-based evaluation enforces strict chronological ordering (train < val < test) to prevent future graph edges from leaking into historical feature computation.'
                  : 'Random split evaluation is reported separately as an upper-bound ablation; it can overestimate performance under evolving phishing campaigns.'}
              </p>
            </section>
          </div>

          {/* Experiment History & Runner */}
          <section className="space-y-3 rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
                  EXPERIMENT HISTORY
                </div>
                <h2 className="mt-0.5 text-sm font-semibold text-[#F3F6FC]">
                  Reproducible configuration tracker
                </h2>
              </div>
              {!isAuthenticated && (
                <StatusPill tone="muted">SIGN IN TO SAVE EXPERIMENTS</StatusPill>
              )}
            </div>

            <form onSubmit={handleSaveExperiment} className="grid gap-2 sm:grid-cols-[1fr_220px_auto]">
              <input
                value={expName}
                onChange={(e) => setExpName(e.target.value)}
                placeholder="Experiment label (e.g. XGBoost Temporal Split v1)..."
                className="rounded border border-[#25344B] bg-[#080D18] px-3 py-1.5 text-xs text-[#F3F6FC] outline-none placeholder:text-[#718096]"
              />
              <select
                value={expFeatureSet}
                onChange={(e) =>
                  setExpFeatureSet(e.target.value as typeof expFeatureSet)
                }
                className="rounded border border-[#25344B] bg-[#080D18] px-2.5 py-1.5 text-xs text-[#F3F6FC]"
              >
                <option value="Transaction only">A. Transaction only</option>
                <option value="Graph only">B. Graph only</option>
                <option value="Transaction + Graph">C. Transaction + Graph</option>
                <option value="Transaction + Graph + Temporal">D. Tx + Graph + Temporal</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded bg-[#3978F6] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#2b66df]"
              >
                {isAuthenticated ? <Plus className="h-3.5 w-3.5" /> : <LockKeyhole className="h-3.5 w-3.5" />}
                Save Experiment
              </button>
            </form>

            <ExperimentTable experiments={experiments} />
          </section>
        </>
      )}
    </div>
  )
}