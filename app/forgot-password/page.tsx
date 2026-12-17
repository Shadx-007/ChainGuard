'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Hexagon } from 'lucide-react'
import { useAuth } from '@/lib/auth/auth-context'

const resetSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
})

export default function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth()
  const [notice, setNotice] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema) })

  const onSubmit = async (values: { email: string }) => {
    const res = await requestPasswordReset(values.email)
    setNotice(res.message)
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="rounded-[4px] border border-[#25344B] bg-[#101827] p-6">
        <div className="mb-4 flex items-center gap-2.5 text-[#3978F6]">
          <Hexagon className="h-6 w-6" />
          <span className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
            PASSWORD RECOVERY
          </span>
        </div>

        <h1 className="text-lg font-semibold text-[#F3F6FC]">Reset your password</h1>
        <p className="mt-1 text-xs text-[#A0AEC0]">
          Enter your institutional email address to receive a password reset link.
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

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded bg-[#3978F6] py-2 text-xs font-semibold text-white hover:bg-[#2b66df]"
          >
            Send Reset Link
          </button>
        </form>

        {notice && (
          <div className="mt-4 rounded border border-[#2B4779] bg-[#121F39] p-3 text-xs text-[#F3F6FC]">
            {notice}
          </div>
        )}

        <div className="mt-4 border-t border-[#1B2940] pt-3 text-center text-xs">
          <Link href="/login" className="text-[#85AAFF] hover:underline">
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  )
}