'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Hexagon } from 'lucide-react'
import { useAuth } from '@/lib/auth/auth-context'
import { useAppContext } from '@/components/providers/app-providers'

const registerSchema = z
  .object({
    name: z.string().min(2, 'Enter your full name.'),
    institution: z.string().min(2, 'Enter your institution or department.'),
    email: z.string().email('Enter a valid email address.'),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })

type RegisterForm = z.infer<typeof registerSchema>

export default function RegisterPage() {
  const router = useRouter()
  const { register: registerUser } = useAuth()
  const { pushToast } = useAppContext()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { institution: 'Dayananda Sagar College of Engineering' },
  })

  const onSubmit = async (values: RegisterForm) => {
    const res = await registerUser({
      name: values.name,
      email: values.email,
      password: values.password,
      institution: values.institution,
    })
    if (res.ok) {
      pushToast({ title: 'Account created', description: res.message, tone: 'success' })
      router.push('/workspace/investigations')
    }
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="rounded-[4px] border border-[#25344B] bg-[#101827] p-6">
        <div className="mb-4 flex items-center gap-2.5 text-[#3978F6]">
          <Hexagon className="h-6 w-6" />
          <span className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
            RESEARCHER REGISTRATION
          </span>
        </div>

        <h1 className="text-lg font-semibold text-[#F3F6FC]">Create a ChainGuard account</h1>
        <p className="mt-1 text-xs text-[#A0AEC0]">
          Enable saved wallet investigations, private graph workspaces, and experiment tracking.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-3.5" noValidate>
          <div>
            <label className="mb-1 block text-xs text-[#A0AEC0]">Full name</label>
            <input
              {...register('name')}
              placeholder="Aarav Sharma"
              className="w-full rounded border border-[#25344B] bg-[#080D18] px-3 py-2 text-xs text-[#F3F6FC] outline-none focus:border-[#3978F6]"
            />
            {errors.name && <p className="mt-1 text-[11px] text-[#F05267]">{errors.name.message}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#A0AEC0]">Institution</label>
            <input
              {...register('institution')}
              className="w-full rounded border border-[#25344B] bg-[#080D18] px-3 py-2 text-xs text-[#F3F6FC] outline-none focus:border-[#3978F6]"
            />
            {errors.institution && (
              <p className="mt-1 text-[11px] text-[#F05267]">{errors.institution.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#A0AEC0]">Email address</label>
            <input
              type="email"
              {...register('email')}
              placeholder="student@dsce.edu.in"
              className="w-full rounded border border-[#25344B] bg-[#080D18] px-3 py-2 text-xs text-[#F3F6FC] outline-none focus:border-[#3978F6]"
            />
            {errors.email && <p className="mt-1 text-[11px] text-[#F05267]">{errors.email.message}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#A0AEC0]">Password</label>
            <input
              type="password"
              {...register('password')}
              className="w-full rounded border border-[#25344B] bg-[#080D18] px-3 py-2 text-xs text-[#F3F6FC] outline-none focus:border-[#3978F6]"
            />
            {errors.password && (
              <p className="mt-1 text-[11px] text-[#F05267]">{errors.password.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#A0AEC0]">Confirm password</label>
            <input
              type="password"
              {...register('confirmPassword')}
              className="w-full rounded border border-[#25344B] bg-[#080D18] px-3 py-2 text-xs text-[#F3F6FC] outline-none focus:border-[#3978F6]"
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-[11px] text-[#F05267]">{errors.confirmPassword.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded bg-[#3978F6] py-2 text-xs font-semibold text-white hover:bg-[#2b66df]"
          >
            {isSubmitting ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <div className="mt-4 border-t border-[#1B2940] pt-3 text-center text-xs">
          <Link href="/login" className="text-[#85AAFF] hover:underline">
            Already registered? Back to sign in
          </Link>
        </div>
      </div>
    </div>
  )
}