'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { getSupabaseClient, getSupabaseConfig } from '@/lib/supabase/client'
import type {
  AuditLogEntry,
  ExperimentRecord,
  GeneratedReport,
  SavedInvestigation,
  SavedNetworkInvestigation,
  UserProfile,
} from '@/types/api'

interface AuthContextValue {
  user: UserProfile | null
  isLoading: boolean
  isAuthenticated: boolean
  isAdmin: boolean
  supabaseConfigured: boolean
  signIn: (email: string, password: string, roleHint?: 'researcher' | 'admin') => Promise<{ ok: boolean; message: string }>
  register: (payload: { name: string; email: string; password: string; institution: string }) => Promise<{ ok: boolean; message: string }>
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; message: string }>
  signOut: () => void
  updateProfile: (updates: Partial<Pick<UserProfile, 'name' | 'institution' | 'department'>>) => void
  savedInvestigations: SavedInvestigation[]
  saveInvestigation: (inv: Omit<SavedInvestigation, 'id' | 'ownerEmail'>) => SavedInvestigation | null
  deleteInvestigation: (id: string) => void
  savedNetworks: SavedNetworkInvestigation[]
  saveNetworkInvestigation: (net: Omit<SavedNetworkInvestigation, 'id' | 'ownerEmail'>) => SavedNetworkInvestigation | null
  deleteNetworkInvestigation: (id: string) => void
  experiments: ExperimentRecord[]
  saveExperiment: (exp: Omit<ExperimentRecord, 'id' | 'ownerEmail' | 'createdAt'>) => ExperimentRecord | null
  reports: GeneratedReport[]
  saveReport: (rep: Omit<GeneratedReport, 'id' | 'ownerEmail' | 'createdAt'>) => GeneratedReport | null
  auditLogs: AuditLogEntry[]
  logAudit: (action: string, resource: string, outcome?: 'success' | 'blocked') => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

const STORAGE_KEYS = {
  user: 'chainguard_user_session_v1',
  investigations: 'chainguard_saved_investigations_v1',
  networks: 'chainguard_saved_networks_v1',
  experiments: 'chainguard_experiments_v1',
  reports: 'chainguard_reports_v1',
  audit: 'chainguard_audit_logs_v1',
}

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function safeWrite<T>(key: string, value: T) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota errors
  }
}

function mapSupabaseUser(supaUser: User): UserProfile {
  const email = supaUser.email ?? 'researcher@dsce.edu.in'
  const meta = (supaUser.user_metadata ?? {}) as Record<string, unknown>
  const appMeta = (supaUser.app_metadata ?? {}) as Record<string, unknown>
  const rawRole = appMeta.role ?? meta.role
  const role: 'researcher' | 'admin' =
    rawRole === 'admin' || email.startsWith('admin@') || email.includes('+admin')
      ? 'admin'
      : 'researcher'

  const fallbackName = email
    .split('@')[0]
    .replace(/[._-]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())

  return {
    id: supaUser.id,
    email,
    name: typeof meta.full_name === 'string' && meta.full_name.trim() ? meta.full_name : fallbackName,
    institution:
      typeof meta.institution === 'string' && meta.institution.trim()
        ? meta.institution
        : 'Dayananda Sagar College of Engineering',
    department:
      typeof meta.department === 'string' && meta.department.trim()
        ? meta.department
        : 'Computer Science & Engineering',
    role,
    authMode: 'supabase',
    createdAt: supaUser.created_at ?? new Date().toISOString(),
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [savedInvestigations, setSavedInvestigations] = useState<SavedInvestigation[]>([])
  const [savedNetworks, setSavedNetworks] = useState<SavedNetworkInvestigation[]>([])
  const [experiments, setExperiments] = useState<ExperimentRecord[]>([])
  const [reports, setReports] = useState<GeneratedReport[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([])

  const supabaseConfigured = getSupabaseConfig().configured

  useEffect(() => {
    setSavedInvestigations(safeRead<SavedInvestigation[]>(STORAGE_KEYS.investigations, []))
    setSavedNetworks(safeRead<SavedNetworkInvestigation[]>(STORAGE_KEYS.networks, []))
    setExperiments(safeRead<ExperimentRecord[]>(STORAGE_KEYS.experiments, []))
    setReports(safeRead<GeneratedReport[]>(STORAGE_KEYS.reports, []))
    setAuditLogs(safeRead<AuditLogEntry[]>(STORAGE_KEYS.audit, []))

    const supabase = getSupabaseClient()
    if (!supabase) {
      setUser(safeRead<UserProfile | null>(STORAGE_KEYS.user, null))
      setIsLoading(false)
      return
    }

    let mounted = true
    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      if (data.session?.user) {
        setUser(mapSupabaseUser(data.session.user))
      } else {
        setUser(null)
      }
      setIsLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return
      setUser(session?.user ? mapSupabaseUser(session.user) : null)
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const logAudit = useCallback(
    (action: string, resource: string, outcome: 'success' | 'blocked' = 'success') => {
      const entry: AuditLogEntry = {
        id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actor: user?.email ?? 'anonymous',
        action,
        resource,
        outcome,
      }
      setAuditLogs((prev) => {
        const next = [entry, ...prev].slice(0, 100)
        safeWrite(STORAGE_KEYS.audit, next)
        return next
      })
    },
    [user?.email],
  )

  const signIn = useCallback(
    async (email: string, password: string, roleHint?: 'researcher' | 'admin') => {
      const cleanEmail = email.trim().toLowerCase()
      if (!cleanEmail || password.length < 8) {
        return { ok: false, message: 'Enter a valid email and an 8+ character password.' }
      }

      const supabase = getSupabaseClient()
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        })
        if (error) {
          logAudit('AUTH_SIGN_IN_FAILED', `session:${cleanEmail}`, 'blocked')
          return { ok: false, message: error.message }
        }
        if (data.user) {
          setUser(mapSupabaseUser(data.user))
          logAudit('AUTH_SIGN_IN', `supabase:${cleanEmail}`, 'success')
          return { ok: true, message: 'Authenticated via Supabase Auth.' }
        }
      }

      const role: 'researcher' | 'admin' =
        roleHint ?? (cleanEmail.startsWith('admin@') || cleanEmail.includes('+admin') ? 'admin' : 'researcher')

      const profile: UserProfile = {
        id: `usr_${btoa(cleanEmail).replace(/[^a-zA-Z0-9]/g, '').slice(0, 10)}`,
        email: cleanEmail,
        name: cleanEmail.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        institution: 'Dayananda Sagar College of Engineering',
        department: 'Computer Science & Engineering',
        role,
        authMode: 'local-demo-session',
        createdAt: new Date().toISOString(),
      }
      setUser(profile)
      safeWrite(STORAGE_KEYS.user, profile)
      logAudit('AUTH_SIGN_IN', `session:${cleanEmail}`, 'success')
      return {
        ok: true,
        message: 'Local research workspace session active.',
      }
    },
    [logAudit],
  )

  const register = useCallback(
    async (payload: { name: string; email: string; password: string; institution: string }) => {
      const cleanEmail = payload.email.trim().toLowerCase()
      if (!cleanEmail || payload.password.length < 8) {
        return { ok: false, message: 'Registration requires a valid email and 8+ character password.' }
      }

      const supabase = getSupabaseClient()
      if (supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: payload.password,
          options: {
            data: {
              full_name: payload.name.trim(),
              institution: payload.institution.trim() || 'Dayananda Sagar College of Engineering',
              department: 'Computer Science & Engineering',
              role: 'researcher',
            },
          },
        })
        if (error) {
          return { ok: false, message: error.message }
        }
        if (data.user && data.session) {
          setUser(mapSupabaseUser(data.user))
          logAudit('AUTH_REGISTER', `supabase:${cleanEmail}`, 'success')
          return { ok: true, message: 'Supabase researcher account created and signed in.' }
        }
        return {
          ok: true,
          message: 'Registration submitted. Check your email inbox to confirm your Supabase account before signing in.',
        }
      }

      const profile: UserProfile = {
        id: `usr_${Date.now().toString(36)}`,
        email: cleanEmail,
        name: payload.name.trim(),
        institution: payload.institution.trim() || 'Dayananda Sagar College of Engineering',
        department: 'Computer Science & Engineering',
        role: 'researcher',
        authMode: 'local-demo-session',
        createdAt: new Date().toISOString(),
      }
      setUser(profile)
      safeWrite(STORAGE_KEYS.user, profile)
      logAudit('AUTH_REGISTER', `user:${cleanEmail}`, 'success')
      return {
        ok: true,
        message: 'Researcher workspace account created and signed in.',
      }
    },
    [logAudit],
  )

  const requestPasswordReset = useCallback(async (email: string) => {
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail.includes('@')) {
      return { ok: false, message: 'Provide a valid email address.' }
    }
    const supabase = getSupabaseClient()
    if (supabase) {
      const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo })
      if (error) {
        return { ok: false, message: error.message }
      }
      return {
        ok: true,
        message: `Supabase password reset link sent to ${cleanEmail}.`,
      }
    }
    return {
      ok: true,
      message: `Local preview: password reset email dispatch for ${cleanEmail} requires Supabase Auth configuration.`,
    }
  }, [])

  const signOut = useCallback(() => {
    if (user) logAudit('AUTH_SIGN_OUT', `session:${user.email}`, 'success')
    const supabase = getSupabaseClient()
    if (supabase) {
      void supabase.auth.signOut()
    }
    setUser(null)
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_KEYS.user)
    }
  }, [logAudit, user])

  const updateProfile = useCallback(
    (updates: Partial<Pick<UserProfile, 'name' | 'institution' | 'department'>>) => {
      const supabase = getSupabaseClient()
      if (supabase && user?.authMode === 'supabase') {
        void supabase.auth.updateUser({
          data: {
            ...(updates.name ? { full_name: updates.name } : {}),
            ...(updates.institution ? { institution: updates.institution } : {}),
            ...(updates.department ? { department: updates.department } : {}),
          },
        })
      }
      setUser((prev) => {
        if (!prev) return prev
        const next = { ...prev, ...updates }
        if (prev.authMode !== 'supabase') {
          safeWrite(STORAGE_KEYS.user, next)
        }
        return next
      })
    },
    [user?.authMode],
  )

  const saveInvestigation = useCallback(
    (inv: Omit<SavedInvestigation, 'id' | 'ownerEmail'>) => {
      if (!user) return null
      const record: SavedInvestigation = {
        ...inv,
        id: `inv_${Date.now().toString(36)}`,
        ownerEmail: user.email,
      }
      setSavedInvestigations((prev) => {
        const next = [record, ...prev]
        safeWrite(STORAGE_KEYS.investigations, next)
        return next
      })
      logAudit('SAVE_INVESTIGATION', inv.walletAddress, 'success')
      return record
    },
    [logAudit, user],
  )

  const deleteInvestigation = useCallback(
    (id: string) => {
      setSavedInvestigations((prev) => {
        const next = prev.filter((item) => item.id !== id)
        safeWrite(STORAGE_KEYS.investigations, next)
        return next
      })
      logAudit('DELETE_INVESTIGATION', id, 'success')
    },
    [logAudit],
  )

  const saveNetworkInvestigation = useCallback(
    (net: Omit<SavedNetworkInvestigation, 'id' | 'ownerEmail'>) => {
      if (!user) return null
      const record: SavedNetworkInvestigation = {
        ...net,
        id: `net_${Date.now().toString(36)}`,
        ownerEmail: user.email,
      }
      setSavedNetworks((prev) => {
        const next = [record, ...prev]
        safeWrite(STORAGE_KEYS.networks, next)
        return next
      })
      logAudit('SAVE_PRIVATE_GRAPH', net.rootAddress, 'success')
      return record
    },
    [logAudit, user],
  )

  const deleteNetworkInvestigation = useCallback(
    (id: string) => {
      setSavedNetworks((prev) => {
        const next = prev.filter((item) => item.id !== id)
        safeWrite(STORAGE_KEYS.networks, next)
        return next
      })
    },
    [],
  )

  const saveExperiment = useCallback(
    (exp: Omit<ExperimentRecord, 'id' | 'ownerEmail' | 'createdAt'>) => {
      if (!user) return null
      const record: ExperimentRecord = {
        ...exp,
        id: `exp_${Date.now().toString(36)}`,
        createdAt: new Date().toISOString(),
        ownerEmail: user.email,
      }
      setExperiments((prev) => {
        const next = [record, ...prev]
        safeWrite(STORAGE_KEYS.experiments, next)
        return next
      })
      logAudit('SAVE_EXPERIMENT', exp.name, 'success')
      return record
    },
    [logAudit, user],
  )

  const saveReport = useCallback(
    (rep: Omit<GeneratedReport, 'id' | 'ownerEmail' | 'createdAt'>) => {
      if (!user) return null
      const record: GeneratedReport = {
        ...rep,
        id: `rep_${Date.now().toString(36)}`,
        createdAt: new Date().toISOString(),
        ownerEmail: user.email,
      }
      setReports((prev) => {
        const next = [record, ...prev]
        safeWrite(STORAGE_KEYS.reports, next)
        return next
      })
      logAudit('EXPORT_REPORT', rep.subject, 'success')
      return record
    },
    [logAudit, user],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      supabaseConfigured,
      signIn,
      register,
      requestPasswordReset,
      signOut,
      updateProfile,
      savedInvestigations,
      saveInvestigation,
      deleteInvestigation,
      savedNetworks,
      saveNetworkInvestigation,
      deleteNetworkInvestigation,
      experiments,
      saveExperiment,
      reports,
      saveReport,
      auditLogs,
      logAudit,
    }),
    [
      auditLogs,
      deleteInvestigation,
      deleteNetworkInvestigation,
      experiments,
      isLoading,
      logAudit,
      register,
      reports,
      requestPasswordReset,
      saveExperiment,
      saveInvestigation,
      saveNetworkInvestigation,
      saveReport,
      savedInvestigations,
      savedNetworks,
      signIn,
      signOut,
      supabaseConfigured,
      updateProfile,
      user,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}