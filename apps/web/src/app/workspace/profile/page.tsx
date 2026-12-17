'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut, UserCheck } from 'lucide-react'
import { ProtectedGate } from '@/components/auth/ProtectedGate'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatusPill } from '@/components/ui/StatusPill'
import { useAuth } from '@/lib/auth/auth-context'
import { useAppContext } from '@/components/providers/app-providers'

export default function ProfilePage() {
  const router = useRouter()
  const { user, updateProfile, signOut } = useAuth()
  const { pushToast } = useAppContext()

  const [name, setName] = useState(user?.name ?? '')
  const [institution, setInstitution] = useState(user?.institution ?? '')
  const [department, setDepartment] = useState(user?.department ?? '')

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    updateProfile({ name, institution, department })
    pushToast({ title: 'Profile updated', tone: 'success' })
  }

  return (
    <ProtectedGate>
      <div className="space-y-6">
        <PageHeader
          eyebrow="ACCOUNT & SESSION MANAGEMENT"
          title="Researcher Profile"
          description="Manage your researcher identity, institutional affiliation, and active workspace session."
          action={
            <button
              type="button"
              onClick={() => {
                signOut()
                router.push('/')
              }}
              className="inline-flex items-center gap-1.5 rounded border border-[#63303A] bg-[#28171E] px-3 py-1.5 text-xs text-[#F05267] hover:bg-[#3a1f29]"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          }
        />

        {user && (
          <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
            <form
              onSubmit={handleSave}
              className="space-y-4 rounded-[4px] border border-[#25344B] bg-[#101827] p-5"
            >
              <div className="flex items-center justify-between border-b border-[#1B2940] pb-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#F3F6FC]">
                  <UserCheck className="h-4 w-4 text-[#22C58B]" /> Identity Details
                </div>
                <StatusPill tone={user.role === 'admin' ? 'cyan' : 'blue'}>
                  ROLE: {user.role.toUpperCase()}
                </StatusPill>
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#A0AEC0]">Full name</label>
                <input
                  value={name || user.name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded border border-[#25344B] bg-[#080D18] px-3 py-2 text-xs text-[#F3F6FC] outline-none focus:border-[#3978F6]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#A0AEC0]">Email</label>
                <input
                  value={user.email}
                  disabled
                  className="w-full rounded border border-[#1B2940] bg-[#080D18] px-3 py-2 font-mono text-xs text-[#718096]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#A0AEC0]">Institution</label>
                <input
                  value={institution || user.institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  className="w-full rounded border border-[#25344B] bg-[#080D18] px-3 py-2 text-xs text-[#F3F6FC] outline-none focus:border-[#3978F6]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#A0AEC0]">Department</label>
                <input
                  value={department || user.department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full rounded border border-[#25344B] bg-[#080D18] px-3 py-2 text-xs text-[#F3F6FC] outline-none focus:border-[#3978F6]"
                />
              </div>

              <button
                type="submit"
                className="rounded bg-[#3978F6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2b66df]"
              >
                Save Changes
              </button>
            </form>

            <aside className="rounded-[4px] border border-[#25344B] bg-[#101827] p-5">
              <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
                SESSION METADATA
              </div>
              <dl className="mt-3 divide-y divide-[#1B2940] text-xs">
                <div className="py-2.5">
                  <dt className="text-[#718096]">Session ID</dt>
                  <dd className="mt-0.5 font-mono text-[#F3F6FC]">{user.id}</dd>
                </div>
                <div className="py-2.5">
                  <dt className="text-[#718096]">Auth Provider Mode</dt>
                  <dd className="mt-0.5 font-mono text-[#21C7D9]">{user.authMode}</dd>
                </div>
                <div className="py-2.5">
                  <dt className="text-[#718096]">Session Established</dt>
                  <dd className="mt-0.5 font-mono text-[#A0AEC0]">{user.createdAt}</dd>
                </div>
              </dl>
            </aside>
          </div>
        )}
      </div>
    </ProtectedGate>
  )
}