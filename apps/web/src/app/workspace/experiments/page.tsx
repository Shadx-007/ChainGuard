'use client'

import Link from 'next/link'
import { ProtectedGate } from '@/components/auth/ProtectedGate'
import { PageHeader } from '@/components/ui/PageHeader'
import { ExperimentTable } from '@/components/ml/ExperimentTable'
import { useAuth } from '@/lib/auth/auth-context'

export default function WorkspaceExperimentsPage() {
  const { experiments } = useAuth()

  return (
    <ProtectedGate>
      <div className="space-y-5">
        <PageHeader
          eyebrow="PRIVATE WORKSPACE · ML RUNS"
          title="Experiments"
          description="Track saved model configurations, feature ablation groups, and split strategies."
          action={
            <Link
              href="/models"
              className="rounded bg-[#3978F6] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#2b66df]"
            >
              Configure in Model Evaluation
            </Link>
          }
        />
        <ExperimentTable experiments={experiments} />
      </div>
    </ProtectedGate>
  )
}