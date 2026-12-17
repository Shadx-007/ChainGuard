'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Hexagon, LockKeyhole } from 'lucide-react'
import { useAuth } from '@/lib/auth/auth-context'
import { useAppContext } from '@/components/providers/app-providers'
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton'

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
})

type LoginForm = z.infer<typeof loginSchema>

function LoginContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { signIn, supabaseConfigured } = useAuth()
  const { pushToast } = useAppContext()
  const [errorMsg, setErrorMsg] = useState('')

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) })

  const onSubmit = async (values: LoginForm) => {
    setErrorMsg('')
    const res = await signIn(values.email, values.password)
    if (!res.ok) {
      setErrorMsg(res.message)
      return
    }
    pushToast({ title: 'Signed in to ChainGuard', description: res.message, tone: 'success' })
    const next = searchParams.get('next') || '/workspace/investigations'
    router.push(next)
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="rounded-[4px] border border-[#25344B] bg-[#101827] p-6">
        <div className="mb-4 flex items-center gap-2.5 text-[#3978F6]">
          <Hexagon className="h-6 w-6" />
          <span className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
            AUTHENTICATED RESEARCH WORKSPACE
          </span>
        </div>

        <h1 className="text-lg font-semibold text-[#F3F6FC]">Sign in to ChainGuard</h1>
        <p className="mt-1 text-xs text-[#A0AEC0]">
          Public wallet lookup and network exploration remain available without an account. Sign in
          to save investigations, private graphs, experiments, and reports.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
          <div>
            <label className="mb-1 block text-xs text-[#A0AEC0]">Email address</label>
            <input
              type="email"
              {...register('email')}
              placeholder="researcher@dsce.edu.in"
              className="w-full rounded border border-[#25344B] bg-[#080D18] px-3 py-2 text-xs text-[#F3F6FC] outline-none focus:border-[#3978F6]"
            />
            {errors.email && <p className="mt-1 text-[11px] text-[#F05267]">{errors.email.message}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#A0AEC0]">Password</label>
            <input
              type="password"
              {...register('password')}
              placeholder="Minimum 8 characters"
              className="w-full rounded border border-[#25344B] bg-[#080D18] px-3 py-2 text-xs text-[#F3F6FC] outline-none focus:border-[#3978F6]"
            />
            {errors.password && (
              <p className="mt-1 text-[11px] text-[#F05267]">{errors.password.message}</p>
            )}
          </div>

          {errorMsg && (
            <div className="rounded border border-[#63303A] bg-[#28171E] px-3 py-2 text-xs text-[#F05267]">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded bg-[#3978F6] py-2 text-xs font-semibold text-white hover:bg-[#2b66df]"
          >
            {isSubmitting ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        {!supabaseConfigured && (
          <div className="mt-4 rounded border border-[#25344B] bg-[#080D18] p-3 text-[11px] text-[#A0AEC0]">
            <div className="font-mono text-[10px] text-[#21C7D9] uppercase">
              LOCAL WORKSPACE SESSION MODE
            </div>
            <p className="mt-1">
              Supabase environment variables are not configured. Use quick researcher/admin fill to
              evaluate protected workspace routes:
            </p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setValue('email', 'researcher@dsce.edu.in')
                  setValue('password', 'dsce2026secure')
                }}
                className="rounded border border-[#25344B] bg-[#142033] px-2.5 py-1 text-[10px] text-[#F3F6FC] hover:border-[#3978F6]"
              >
                Fill Researcher
              </button>
              <button
                type="button"
                onClick={() => {
                  setValue('email', 'admin@dsce.edu.in')
                  setValue('password', 'dsce2026admin')
                }}
                className="rounded border border-[#25344B] bg-[#142033] px-2.5 py-1 text-[10px] text-[#21C7D9] hover:border-[#21C7D9]"
              >
                Fill Admin Role
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-[#1B2940] pt-3 text-xs">
          <Link href="/forgot-password" className="text-[#85AAFF] hover:underline">
            Forgot password?
          </Link>
          <Link href="/register" className="text-[#85AAFF] hover:underline">
            Create researcher account
          </Link>
        </div>

        <div className="mt-3 flex items-center gap-2 text-[10px] text-[#718096]">
          <LockKeyhole className="h-3.5 w-3.5 shrink-0" />
          <span>Role-based access control enforces separate Researcher and Admin privileges.</span>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoadingSkeleton rows={4} />}>
      <LoginContent />
    </Suspense>
  )
}