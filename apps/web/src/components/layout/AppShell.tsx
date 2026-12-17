'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Activity,
  Bell,
  Blocks,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Database,
  FileText,
  Fingerprint,
  FlaskConical,
  FolderKanban,
  Hexagon,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Menu,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings2,
  Shield,
  ShieldCheck,
  User as UserIcon,
  Wallet,
  X,
} from 'lucide-react'
import { useAuth } from '@/lib/auth/auth-context'
import { useAppContext } from '@/components/providers/app-providers'
import { StatusPill } from '@/components/ui/StatusPill'

interface NavItem {
  label: string
  href: string
  icon: typeof LayoutDashboard
  group: string
  authOnly?: boolean
  adminOnly?: boolean
  shortcut?: string
}

const SIDEBAR_ITEMS: NavItem[] = [
  { label: 'Overview', href: '/', icon: LayoutDashboard, group: 'WORKSPACE' },
  {
    label: 'Wallet Investigation',
    href: '/investigate',
    icon: Wallet,
    group: 'INTELLIGENCE',
    shortcut: '⌘K',
  },
  { label: 'Network Explorer', href: '/network', icon: Network, group: 'INTELLIGENCE' },
  { label: 'Transaction Intelligence', href: '/transactions', icon: Activity, group: 'INTELLIGENCE' },
  { label: 'Model Evaluation', href: '/models', icon: FlaskConical, group: 'RESEARCH' },
  { label: 'Datasets', href: '/datasets', icon: Database, group: 'RESEARCH' },
  {
    label: 'Saved Investigations',
    href: '/workspace/investigations',
    icon: FolderKanban,
    group: 'PRIVATE WORKSPACE',
    authOnly: true,
  },
  {
    label: 'Private Graphs',
    href: '/workspace/networks',
    icon: Blocks,
    group: 'PRIVATE WORKSPACE',
    authOnly: true,
  },
  {
    label: 'Experiments',
    href: '/workspace/experiments',
    icon: FlaskConical,
    group: 'PRIVATE WORKSPACE',
    authOnly: true,
  },
  {
    label: 'Reports',
    href: '/workspace/reports',
    icon: FileText,
    group: 'PRIVATE WORKSPACE',
    authOnly: true,
  },
  { label: 'Methodology & Refs', href: '/methodology', icon: BookOpen, group: 'DOCUMENTATION' },
  { label: 'Project Overview', href: '/project', icon: Fingerprint, group: 'DOCUMENTATION' },
  { label: 'Settings', href: '/workspace/settings', icon: Settings2, group: 'SYSTEM' },
  {
    label: 'Administration',
    href: '/workspace/admin',
    icon: Shield,
    group: 'SYSTEM',
    adminOnly: true,
  },
]

const TOP_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Investigate', href: '/investigate' },
  { label: 'Network Explorer', href: '/network' },
  { label: 'Models', href: '/models' },
  { label: 'Research', href: '/methodology' },
]

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, isAuthenticated, isAdmin, signOut } = useAuth()
  const { health, refreshHealth } = useAppContext()

  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [quickSearchOpen, setQuickSearchOpen] = useState(false)
  const [quickQuery, setQuickQuery] = useState('')
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)

  useEffect(() => {
    setMobileOpen(false)
    setUserMenuOpen(false)
    setNotifOpen(false)
  }, [pathname])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setQuickSearchOpen((v) => !v)
      }
      if (e.key === 'Escape') {
        setQuickSearchOpen(false)
        setUserMenuOpen(false)
        setNotifOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const visibleSidebarItems = useMemo(
    () =>
      SIDEBAR_ITEMS.filter((item) => {
        if (item.adminOnly) return isAdmin
        return true
      }),
    [isAdmin],
  )

  const currentNav = useMemo(() => {
    return (
      SIDEBAR_ITEMS.find((i) => i.href === pathname) ??
      (pathname.startsWith('/workspace/profile')
        ? { label: 'User Profile', href: pathname, icon: UserIcon, group: 'ACCOUNT' }
        : pathname === '/login'
          ? { label: 'Sign In', href: '/login', icon: LockKeyhole, group: 'ACCOUNT' }
          : pathname === '/register'
            ? { label: 'Create Account', href: '/register', icon: LockKeyhole, group: 'ACCOUNT' }
            : pathname === '/forgot-password'
              ? { label: 'Password Reset', href: '/forgot-password', icon: LockKeyhole, group: 'ACCOUNT' }
              : { label: 'ChainGuard', href: pathname, icon: LayoutDashboard, group: 'WORKSPACE' })
    )
  }, [pathname])

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const q = quickQuery.trim()
    if (!q) return
    if (/^0x[a-fA-F0-9]{40}$/.test(q)) {
      router.push(`/investigate?address=${encodeURIComponent(q)}`)
      setQuickSearchOpen(false)
      setQuickQuery('')
      return
    }
    const matched = visibleSidebarItems.find((item) =>
      item.label.toLowerCase().includes(q.toLowerCase()),
    )
    if (matched) {
      router.push(matched.href)
    } else {
      router.push(`/investigate?address=${encodeURIComponent(q)}`)
    }
    setQuickSearchOpen(false)
    setQuickQuery('')
  }

  let renderedGroup = ''
  const CurrentIcon = currentNav.icon

  return (
    <div className="min-h-screen bg-[#080D18] text-[#F3F6FC]">
      {/* Fixed Top Navigation */}
      <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between gap-4 border-b border-[#1B2940] bg-[#0B1220] px-4 lg:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#25344B] bg-[#101827] text-[#A0AEC0] hover:text-[#F3F6FC] lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <Link href="/" className="flex items-center gap-2.5 text-[#F3F6FC]">
            <div className="relative grid h-7 w-7 place-items-center rounded border border-[#2B4779] bg-[#121F39] text-[#3978F6]">
              <Hexagon className="h-4 w-4" strokeWidth={1.8} />
              <span className="absolute h-1 w-1 rounded-full bg-[#21C7D9]" />
            </div>
            <span className="text-[15px] font-bold tracking-tight">
              Chain<span className="font-medium text-[#A0AEC0]">Guard</span>
            </span>
          </Link>

          <span className="hidden h-4 w-px bg-[#25344B] sm:inline-block" />
          <span className="hidden font-mono text-[10px] tracking-[0.14em] text-[#718096] uppercase sm:inline-block">
            ETH THREAT INTELLIGENCE
          </span>
        </div>

        {/* Center Top Navigation Links */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-6 lg:flex">
          {TOP_LINKS.map((link) => {
            const active = pathname === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-xs font-medium transition-colors ${
                  active ? 'text-[#F3F6FC]' : 'text-[#A0AEC0] hover:text-[#F3F6FC]'
                }`}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5">
          <div className="hidden items-center gap-2 md:flex">
            <StatusPill tone={health?.backendConnected ? 'green' : 'amber'}>
              {health?.backendConnected ? 'API ONLINE' : 'ETH MAINNET · DEMO/HIST'}
            </StatusPill>
          </div>

          <Link
            href="/project"
            className="hidden rounded border border-[#25344B] bg-[#101827] px-2.5 py-1 text-[11px] font-medium text-[#A0AEC0] hover:border-[#3978F6]/50 hover:text-[#F3F6FC] xl:inline-flex"
          >
            Documentation
          </Link>

          <button
            type="button"
            onClick={() => setQuickSearchOpen((v) => !v)}
            aria-label="Global search"
            title="Quick search (⌘K)"
            className="inline-flex h-8 w-8 items-center justify-center rounded border border-transparent text-[#A0AEC0] hover:border-[#25344B] hover:bg-[#142033] hover:text-[#F3F6FC]"
          >
            <Search className="h-4 w-4" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="System status notifications"
              className="relative inline-flex h-8 w-8 items-center justify-center rounded border border-transparent text-[#A0AEC0] hover:border-[#25344B] hover:bg-[#142033] hover:text-[#F3F6FC]"
            >
              <Bell className="h-4 w-4" />
              <span
                className={`absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full ${
                  health?.backendConnected ? 'bg-[#22C58B]' : 'bg-[#F5A623]'
                }`}
              />
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded border border-[#25344B] bg-[#101827] p-3 shadow-2xl">
                <div className="flex items-center justify-between border-b border-[#1B2940] pb-2">
                  <span className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
                    PIPELINE TELEMETRY
                  </span>
                  <button
                    type="button"
                    onClick={() => void refreshHealth()}
                    className="text-[11px] text-[#3978F6] hover:underline"
                  >
                    Recheck
                  </button>
                </div>
                <ul className="mt-2 space-y-2 text-[11px] text-[#A0AEC0]">
                  <li className="flex items-center justify-between">
                    <span>FastAPI Analysis Engine</span>
                    <span className={health?.backendConnected ? 'text-[#22C58B]' : 'text-[#F5A623]'}>
                      {health?.backendConnected ? 'Connected' : 'Offline'}
                    </span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span>Forta Historical Registry</span>
                    <span className={health?.historicalDatasetAvailable ? 'text-[#22C58B]' : 'text-[#718096]'}>
                      {health?.historicalDatasetAvailable ? 'Loaded (15.2k)' : 'Unavailable'}
                    </span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span>ML Inference Models</span>
                    <span className={health?.mlModelLoaded ? 'text-[#22C58B]' : 'text-[#718096]'}>
                      {health?.mlModelLoaded ? health.loadedModels.join(', ') : 'Not deployed'}
                    </span>
                  </li>
                </ul>
              </div>
            )}
          </div>

          {isAuthenticated && user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded border border-[#25344B] bg-[#101827] px-2.5 py-1 text-xs text-[#F3F6FC] hover:bg-[#142033]"
              >
                <span className="grid h-5 w-5 place-items-center rounded-full bg-[#1B2940] font-mono text-[10px] text-[#85AAFF]">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden max-w-[110px] truncate sm:inline">{user.name}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#718096]" />
              </button>
              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded border border-[#25344B] bg-[#101827] p-1.5 shadow-2xl">
                  <div className="border-b border-[#1B2940] px-2.5 py-2">
                    <div className="truncate text-xs font-medium text-[#F3F6FC]">{user.name}</div>
                    <div className="truncate font-mono text-[10px] text-[#718096]">{user.email}</div>
                    <div className="mt-1 inline-block rounded bg-[#142033] px-1.5 py-0.5 font-mono text-[9px] text-[#21C7D9] uppercase">
                      {user.role}
                    </div>
                  </div>
                  <Link
                    href="/workspace/profile"
                    className="mt-1 flex items-center gap-2 rounded px-2.5 py-1.5 text-xs text-[#A0AEC0] hover:bg-[#142033] hover:text-[#F3F6FC]"
                  >
                    <UserIcon className="h-3.5 w-3.5" /> User Profile
                  </Link>
                  <Link
                    href="/workspace/investigations"
                    className="flex items-center gap-2 rounded px-2.5 py-1.5 text-xs text-[#A0AEC0] hover:bg-[#142033] hover:text-[#F3F6FC]"
                  >
                    <FolderKanban className="h-3.5 w-3.5" /> Saved Investigations
                  </Link>
                  {isAdmin && (
                    <Link
                      href="/workspace/admin"
                      className="flex items-center gap-2 rounded px-2.5 py-1.5 text-xs text-[#21C7D9] hover:bg-[#142033]"
                    >
                      <Shield className="h-3.5 w-3.5" /> Admin Controls
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      signOut()
                      router.push('/')
                    }}
                    className="mt-1 flex w-full items-center gap-2 rounded border-t border-[#1B2940] px-2.5 py-2 text-left text-xs text-[#F05267] hover:bg-[#28171E]/60"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded border border-[#2B4779] bg-[#121F39] px-3 py-1.5 text-xs font-medium text-[#F3F6FC] hover:bg-[#1b3159]"
            >
              <LockKeyhole className="h-3.5 w-3.5 text-[#3978F6]" />
              <span>Sign In</span>
            </Link>
          )}
        </div>
      </header>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#040811]/70 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Collapsible Application Sidebar */}
      <aside
        aria-label="Workspace navigation"
        className={`fixed top-14 bottom-0 left-0 z-30 flex flex-col border-r border-[#1B2940] bg-[#0B1220] transition-all duration-200 ${
          collapsed ? 'w-16 px-2' : 'w-60 px-3'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex items-center justify-between py-3">
          {!collapsed && (
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded border border-[#234452] bg-[#102631] text-[#21C7D9]">
                <Blocks className="h-4 w-4" />
              </span>
              <div className="min-w-0 leading-tight">
                <div className="truncate text-[11px] font-semibold text-[#F3F6FC]">DSCE Research</div>
                <div className="truncate text-[10px] text-[#718096]">
                  {isAuthenticated ? 'Authenticated' : 'Public Workspace'}
                </div>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden h-7 w-7 items-center justify-center rounded text-[#718096] hover:bg-[#142033] hover:text-[#F3F6FC] lg:inline-flex"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto pr-0.5 pb-3">
          {visibleSidebarItems.map((item) => {
            const showGroup = renderedGroup !== item.group
            renderedGroup = item.group
            const active = pathname === item.href
            const Icon = item.icon
            return (
              <div key={item.href}>
                {showGroup && !collapsed && (
                  <div className="mt-3 mb-1 px-2 font-mono text-[9px] tracking-[0.12em] text-[#718096] uppercase">
                    {item.group}
                  </div>
                )}
                <Link
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={`flex min-h-[34px] items-center gap-2.5 rounded-[3px] border px-2.5 text-xs transition-colors ${
                    active
                      ? 'border-[#2B4779] bg-[#14233B] text-[#F3F6FC] shadow-[inset_2px_0_0_#3978F6]'
                      : 'border-transparent text-[#A0AEC0] hover:bg-[#142033] hover:text-[#F3F6FC]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${active ? 'text-[#3978F6]' : 'text-[#718096]'}`}
                  />
                  {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                  {!collapsed && item.authOnly && !isAuthenticated && (
                    <LockKeyhole className="h-3 w-3 text-[#718096]" />
                  )}
                  {!collapsed && item.shortcut && (
                    <kbd className="rounded border border-[#25344B] px-1 py-0.5 font-mono text-[9px] text-[#718096]">
                      {item.shortcut}
                    </kbd>
                  )}
                </Link>
              </div>
            )
          })}
        </nav>

        {!collapsed && (
          <div className="border-t border-[#1B2940] py-3">
            <div className="rounded-[3px] border border-[#25344B] bg-[#101827] p-2.5">
              <div className="flex items-center gap-1.5 font-mono text-[9px] tracking-wider text-[#718096] uppercase">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    health?.backendConnected ? 'bg-[#22C58B]' : 'bg-[#F5A623]'
                  }`}
                />
                {health?.backendConnected ? 'FASTAPI CONNECTED' : 'LOCAL / DEMO MODE'}
              </div>
              <p className="mt-1 text-[10px] leading-snug text-[#A0AEC0]">
                {health?.backendConnected
                  ? 'Live inference & graph pipeline active.'
                  : 'Forta historical registry active. Sample data explicitly labeled.'}
              </p>
              <Link
                href="/workspace/settings"
                className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-medium text-[#3978F6] hover:underline"
              >
                Inspect API status <ChevronRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content Container */}
      <div
        className={`flex min-h-screen flex-col pt-14 transition-all duration-200 ${
          collapsed ? 'lg:pl-16' : 'lg:pl-60'
        }`}
      >
        {/* Breadcrumb Topline */}
        <div className="flex h-10 items-center justify-between border-b border-[#1B2940] bg-[#0B1220] px-4 lg:px-8">
          <div className="flex items-center gap-2 text-[11px] text-[#718096]">
            <Link href="/" className="hover:text-[#F3F6FC]">
              ChainGuard
            </Link>
            <ChevronRight className="h-3 w-3" />
            <CurrentIcon className="h-3.5 w-3.5 text-[#3978F6]" />
            <span className="font-medium text-[#F3F6FC]">{currentNav.label}</span>
          </div>

          <div className="flex items-center gap-3 font-mono text-[10px]">
            <span className="hidden items-center gap-1.5 text-[#A0AEC0] sm:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5 text-[#22C58B]" />
              Public research access
            </span>
            <span
              className={`inline-flex items-center gap-1.5 ${
                health?.backendConnected ? 'text-[#22C58B]' : 'text-[#F5A623]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  health?.backendConnected ? 'bg-[#22C58B]' : 'bg-[#F5A623]'
                }`}
              />
              {health?.backendConnected ? 'API ONLINE' : 'API OFFLINE'}
            </span>
          </div>
        </div>

        {/* Global ⌘K Quick Search Bar */}
        {quickSearchOpen && (
          <form
            onSubmit={handleQuickSubmit}
            className="flex items-center gap-2.5 border-b border-[#25344B] bg-[#101827] px-4 py-2 lg:px-8"
          >
            <Search className="h-4 w-4 text-[#3978F6]" />
            <input
              autoFocus
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Jump to module or enter Ethereum wallet address (0x...)..."
              aria-label="Global quick search"
              className="flex-1 bg-transparent font-mono text-xs text-[#F3F6FC] outline-none placeholder:font-sans placeholder:text-[#718096]"
            />
            <button
              type="submit"
              className="rounded bg-[#3978F6] px-3 py-1 text-xs font-medium text-white hover:bg-[#2b66df]"
            >
              Go
            </button>
            <button
              type="button"
              onClick={() => setQuickSearchOpen(false)}
              aria-label="Close quick search"
              className="text-[#718096] hover:text-[#F3F6FC]"
            >
              <X className="h-4 w-4" />
            </button>
          </form>
        )}

        {/* Active Page Body */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 lg:px-8">{children}</main>

        {/* Institutional Footer */}
        <footer className="border-t border-[#1B2940] bg-[#0B1220] px-4 py-4 text-[11px] text-[#718096] lg:px-8">
          <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="font-semibold text-[#F3F6FC]">ChainGuard</strong>
              <span>·</span>
              <span>Department of Computer Science and Engineering (DSCE)</span>
              <span>·</span>
              <span>Academic Year 2026–2027</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono text-[10px]">
              <span>CYBERSECURITY RESEARCH</span>
              <span>·</span>
              <span className="text-[#21C7D9]">SDG 16 (16.4)</span>
              <span>·</span>
              <span className="text-[#22C58B]">SDG 9</span>
              <span>·</span>
              <Link href="/project" className="text-[#A0AEC0] hover:text-[#F3F6FC]">
                Documentation
              </Link>
              <Link href="/methodology" className="text-[#A0AEC0] hover:text-[#F3F6FC]">
                References
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}