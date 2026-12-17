'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { AuthProvider } from '@/lib/auth/auth-context'
import { apiClient } from '@/lib/api/client'
import type { HealthResponse } from '@/types/api'
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react'

export type ToastTone = 'info' | 'success' | 'warning' | 'danger'

interface ToastItem {
  id: string
  title: string
  description?: string
  tone: ToastTone
}

interface AppContextValue {
  health: HealthResponse | null
  checkingHealth: boolean
  refreshHealth: () => Promise<void>
  pushToast: (toast: Omit<ToastItem, 'id'>) => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [checkingHealth, setCheckingHealth] = useState(true)
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const refreshHealth = useCallback(async () => {
    setCheckingHealth(true)
    try {
      const data = await apiClient.getHealth()
      setHealth(data)
    } catch {
      setHealth({
        status: 'offline',
        service: 'ChainGuard Proxy',
        version: '1.0.0',
        backendConnected: false,
        databaseConnected: false,
        ethereumProviderConnected: false,
        mlModelLoaded: false,
        loadedModels: [],
        historicalDatasetAvailable: true,
        checkedAt: new Date().toISOString(),
        message: 'Health check failed.',
      })
    } finally {
      setCheckingHealth(false)
    }
  }, [])

  useEffect(() => {
    void refreshHealth()
  }, [refreshHealth])

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev, { ...toast, id }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4500)
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const value = useMemo(
    () => ({ health, checkingHealth, refreshHealth, pushToast }),
    [health, checkingHealth, refreshHealth, pushToast],
  )

  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <AppContext.Provider value={value}>
          {children}
          <div
            className="fixed bottom-4 right-4 z-[80] flex max-w-sm flex-col gap-2"
            aria-live="polite"
            aria-label="Notifications"
          >
            {toasts.map((t) => (
              <div
                key={t.id}
                role="status"
                className="flex items-start gap-2.5 rounded border border-[#25344B] bg-[#101827] px-3.5 py-2.5 text-xs text-[#F3F6FC] shadow-xl"
              >
                {t.tone === 'success' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#22C58B]" />}
                {t.tone === 'warning' && <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F5A623]" />}
                {t.tone === 'danger' && <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F05267]" />}
                {t.tone === 'info' && <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#3978F6]" />}
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-[#F3F6FC]">{t.title}</div>
                  {t.description && (
                    <div className="mt-0.5 text-[11px] leading-snug text-[#A0AEC0]">{t.description}</div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(t.id)}
                  aria-label="Dismiss notification"
                  className="text-[#718096] hover:text-[#F3F6FC]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </AppContext.Provider>
      </AuthProvider>
    </MotionConfig>
  )
}

export function useAppContext() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useAppContext must be used within AppProviders')
  return ctx
}