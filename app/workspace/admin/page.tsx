'use client'

import { useState } from 'react'
import { Database, Shield, Sliders, Users } from 'lucide-react'
import { ProtectedGate } from '@/components/auth/ProtectedGate'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatusPill } from '@/components/ui/StatusPill'
import { useAuth } from '@/lib/auth/auth-context'
import { useAppContext } from '@/components/providers/app-providers'

export default function AdminPage() {
  const { auditLogs, logAudit } = useAuth()
  const { pushToast } = useAppContext()
  const [threshold, setThreshold] = useState('0.65')
  const [activeModel, setActiveModel] = useState('xgboost-v1')

  return (
    <ProtectedGate requireAdmin>
      <div className="space-y-6">
        <PageHeader
          eyebrow="ROLE-BASED GOVERNANCE · ADMIN ONLY"
          title="Platform Administration"
          description="Manage model registry versions, dataset governance, decision thresholds, and security audit logs."
          action={<StatusPill tone="cyan">ADMIN PRIVILEGE VERIFIED</StatusPill>}
        />

        <div className="grid gap-4 md:grid-cols-3">
          <article className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F3F6FC]">
              <Users className="h-4 w-4 text-[#3978F6]" /> User Management
            </div>
            <p className="mt-1.5 text-[11px] text-[#A0AEC0]">
              Role assignment (`researcher`, `admin`) enforced via Supabase RLS / server-side RBAC.
            </p>
          </article>
          <article className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F3F6FC]">
              <Database className="h-4 w-4 text-[#21C7D9]" /> Dataset Governance
            </div>
            <p className="mt-1.5 text-[11px] text-[#A0AEC0]">
              Forta Mainnet & Optimism label registries verified. Private uploads quarantined until
              schema review.
            </p>
          </article>
          <article className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F3F6FC]">
              <Shield className="h-4 w-4 text-[#22C58B]" /> Active Security Audit
            </div>
            <p className="mt-1.5 font-mono text-xs text-[#F3F6FC]">
              {auditLogs.length} recorded workspace events
            </p>
          </article>
        </div>

        {/* Model & Threshold Config */}
        <section className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#F3F6FC]">
            <Sliders className="h-4 w-4 text-[#8B5CF6]" /> Model Version & Threshold Policy
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] text-[#A0AEC0]">Active Classifier</label>
              <select
                value={activeModel}
                onChange={(e) => setActiveModel(e.target.value)}
                className="w-full rounded border border-[#25344B] bg-[#080D18] px-2.5 py-1.5 font-mono text-xs text-[#F3F6FC]"
              >
                <option value="random-forest-v1">random-forest-v1</option>
                <option value="xgboost-v1">xgboost-v1</option>
                <option value="gcn-optional-v1">gcn-optional-v1</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#A0AEC0]">Decision Threshold</label>
              <input
                type="number"
                step="0.05"
                min="0.1"
                max="0.95"
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                className="w-full rounded border border-[#25344B] bg-[#080D18] px-2.5 py-1.5 font-mono text-xs text-[#F3F6FC]"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => {
                  logAudit('UPDATE_MODEL_POLICY', `${activeModel}@${threshold}`, 'success')
                  pushToast({
                    title: 'Policy stage logged',
                    description: `${activeModel} threshold ${threshold} (syncs when FastAPI admin endpoint is wired).`,
                    tone: 'info',
                  })
                }}
                className="w-full rounded bg-[#3978F6] py-1.5 text-xs font-medium text-white hover:bg-[#2b66df]"
              >
                Apply Policy
              </button>
            </div>
          </div>
        </section>

        {/* Audit Logs */}
        <section className="overflow-hidden rounded-[4px] border border-[#25344B] bg-[#101827]">
          <div className="border-b border-[#25344B] px-4 py-3 text-xs font-semibold text-[#F3F6FC]">
            Audit Logs
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#25344B] bg-[#0B1220] font-mono text-[10px] text-[#718096] uppercase">
                  <th className="px-4 py-2">Timestamp</th>
                  <th className="px-4 py-2">Actor</th>
                  <th className="px-4 py-2">Action</th>
                  <th className="px-4 py-2">Resource</th>
                  <th className="px-4 py-2">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B2940] font-mono text-[11px]">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center font-sans text-[#718096]">
                      No audit events recorded in this session yet.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#142033]/50">
                      <td className="px-4 py-2 text-[#718096]">{log.timestamp.slice(0, 19)}</td>
                      <td className="px-4 py-2 text-[#A0AEC0]">{log.actor}</td>
                      <td className="px-4 py-2 text-[#F3F6FC]">{log.action}</td>
                      <td className="px-4 py-2 text-[#21C7D9]">{log.resource}</td>
                      <td className="px-4 py-2 text-[#22C58B]">{log.outcome}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </ProtectedGate>
  )
}