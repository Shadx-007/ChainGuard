'use client'

import Link from 'next/link'
import { LockKeyhole, ShieldAlert } from 'lucide-react'
import { useAuth } from '@/lib/auth/auth-context'
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton'

export function ProtectedGate({
  children,
  requireAdmin = false,
}: {
  children: React.ReactNode
  requireAdmin?: boolean
}) {
  const { isAuthenticated, isAdmin, isLoading } = useAuth()

  if (isLoading) return <LoadingSkeleton rows={4} />

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-lg rounded-[4px] border border-[#25344B] bg-[#101827] p-8 text-center">
        <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded border border-[#2B4779] bg-[#121F39] text-[#3978F6]">
          <LockKeyhole className="h-5 w-5" />
        </div>
        <h1 className="text-base font-semibold text-[#F3F6FC]">Authentication Required</h1>
        <p className="mt-1.5 text-xs leading-relaxed text-[#A0AEC0]">
          This private workspace module stores researcher investigations, graphs, experiments, and
          reports. Public wallet analysis remains accessible without an account.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link
            href="/login"
            className="rounded bg-[#3978F6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2b66df]"
          >
            Sign In
          </Link>
          <Link
            href="/investigate"
            className="rounded border border-[#25344B] bg-[#142033] px-4 py-2 text-xs text-[#F3F6FC]"
          >
            Return to Public Analysis
          </Link>
        </div>
      </div>
    )
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="mx-auto max-w-lg rounded-[4px] border border-[#63303A] bg-[#28171E]/50 p-8 text-center">
        <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded border border-[#63303A] bg-[#080D18] text-[#F05267]">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <h1 className="text-base font-semibold text-[#F3F6FC]">403 · Administrator Access Only</h1>
        <p className="mt-1.5 text-xs leading-relaxed text-[#A0AEC0]">
          Your account has the <code className="font-mono text-[#F3F6FC]">researcher</code> role.
          Administrative controls (user management, model promotion, audit logs) are restricted to
          authorized administrators.
        </p>
      </div>
    )
  }

  return <>{children}</>
}