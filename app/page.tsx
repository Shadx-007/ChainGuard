'use client'

import Link from 'next/link'
import {
  ArrowRight,
  Fingerprint,
  FlaskConical,
  GitBranch,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { HeroNetworkPreview } from '@/components/graph/HeroNetworkPreview'
import { StatusPill } from '@/components/ui/StatusPill'
import { useAppContext } from '@/components/providers/app-providers'
import { SAMPLE_DEMO_ADDRESS } from '@/lib/data/demo-samples'

const CAPABILITIES = [
  {
    icon: ShieldAlert,
    title: 'Wallet Risk Assessment',
    description:
      'Evaluate Ethereum wallet behaviour using graph topology, transfer cadence, and historical label registries. Outputs remain decision-support signals, never proof of intent.',
    action: 'Investigate wallet',
    href: '/investigate',
    accent: 'text-[#3978F6] border-[#2B4779] bg-[#121F39]',
  },
  {
    icon: GitBranch,
    title: 'Transaction Graph Intelligence',
    description:
      'Explore directed ETH transfers, multi-hop ego networks, and collector/consolidation motifs with Cytoscape layouts and node/edge metadata inspection.',
    action: 'Open network explorer',
    href: '/network',
    accent: 'text-[#21C7D9] border-[#234452] bg-[#102631]',
  },
  {
    icon: FlaskConical,
    title: 'Machine Learning Detection',
    description:
      'Compare Random Forest, XGBoost, and optional GCN architectures under strict temporal splits, ablation studies, and imbalance-aware PR-AUC evaluation.',
    action: 'View model evaluation',
    href: '/models',
    accent: 'text-[#8B5CF6] border-[#49396E] bg-[#211C32]',
  },
  {
    icon: Fingerprint,
    title: 'Explainable Security Analysis',
    description:
      'Surface feature-level contributions (PageRank, betweenness, risky-neighbour ratio) alongside dataset provenance and explicit uncertainty bounds.',
    action: 'Read methodology',
    href: '/methodology',
    accent: 'text-[#22C58B] border-[#245849] bg-[#10251F]',
  },
]

const PIPELINE_STEPS = [
  'Data Collection',
  'Preprocessing',
  'Graph Construction',
  'Feature Engineering',
  'ML Classification',
  'Risk Analysis',
]

export default function HomePage() {
  const { health } = useAppContext()

  return (
    <div className="space-y-8">
      <section className="grid overflow-hidden rounded-[4px] border border-[#25344B] bg-[#0B1220] lg:grid-cols-[1.05fr_0.95fr]">
        <div className="flex flex-col justify-center p-6 sm:p-9">
          <div className="flex items-center gap-2.5 font-mono text-[10px] tracking-[0.16em] text-[#A0AEC0] uppercase">
            <span className="h-px w-5 bg-[#21C7D9]" />
            BLOCKCHAIN THREAT INTELLIGENCE
          </div>

          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[#F3F6FC] sm:text-3xl lg:text-[34px] lg:leading-[1.2]">
            Detect. Analyse. <span className="text-[#3978F6]">Understand.</span> Ethereum Wallet
            Threats.
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#A0AEC0]">
            An intelligent Ethereum wallet security research platform combining transaction graph
            analysis, behavioural features and machine learning to identify potentially
            phishing-associated accounts.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/investigate"
              className="inline-flex items-center gap-2 rounded-[3px] bg-[#3978F6] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#2b66df]"
            >
              <Search className="h-3.5 w-3.5" />
              Investigate Wallet
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/methodology"
              className="inline-flex items-center gap-2 rounded-[3px] border border-[#25344B] bg-[#101827] px-4 py-2.5 text-xs font-medium text-[#F3F6FC] hover:border-[#3978F6]/60 hover:bg-[#142033]"
            >
              Explore Research
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3 text-[11px] text-[#718096]">
            <span className="inline-flex items-center gap-1.5 text-[#A0AEC0]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#22C58B]" /> Public research access
            </span>
            <span>·</span>
            <span>No login required for public analysis</span>
            <span>·</span>
            <span>DSCE CSE 2026–2027</span>
          </div>
        </div>

        <div className="border-t border-[#1B2940] lg:border-t-0 lg:border-l">
          <HeroNetworkPreview />
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[4px] border border-[#25344B] bg-[#101827] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-[#718096]">BACKEND API</span>
            <StatusPill tone={health?.backendConnected ? 'green' : 'amber'}>
              {health?.backendConnected ? 'CONNECTED' : 'OFFLINE · FALLBACK'}
            </StatusPill>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-[#718096]">FORTA REGISTRY</span>
            <StatusPill tone={health?.historicalDatasetAvailable ? 'green' : 'muted'}>
              {health?.historicalDatasetAvailable ? '15.2K VERIFIED LABELS' : 'UNAVAILABLE'}
            </StatusPill>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-[#718096]">ML PIPELINE</span>
            <StatusPill tone={health?.mlModelLoaded ? 'blue' : 'muted'}>
              {health?.mlModelLoaded ? health.loadedModels.join(', ') : 'NO MODEL DEPLOYED'}
            </StatusPill>
          </div>
        </div>
        <div className="font-mono text-[10px] text-[#718096]">
          ETHEREUM MAINNET · DSCE AY 2026–2027
        </div>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
              PLATFORM CAPABILITIES
            </div>
            <h2 className="mt-0.5 text-lg font-semibold text-[#F3F6FC]">
              Trace behaviour. Surface signals.
            </h2>
          </div>
          <span className="text-xs text-[#718096]">
            Evidence-led threat intelligence framework
          </span>
        </div>

        <div className="grid divide-y divide-[#25344B] rounded-[4px] border border-[#25344B] bg-[#101827] md:grid-cols-2 md:divide-x md:divide-y-0 lg:grid-cols-4">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon
            return (
              <article key={cap.title} className="flex flex-col justify-between p-5">
                <div>
                  <div
                    className={`mb-3 grid h-8 w-8 place-items-center rounded-[3px] border ${cap.accent}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-[#F3F6FC]">{cap.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#A0AEC0]">{cap.description}</p>
                </div>
                <Link
                  href={cap.href}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#3978F6] hover:underline"
                >
                  {cap.action} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </article>
            )
          })}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-[4px] border border-[#25344B] bg-[#101827] p-5">
          <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
            RESEARCH OVERVIEW
          </div>
          <h2 className="mt-1 text-base font-semibold text-[#F3F6FC]">
            Problem, objectives & graph-centric methodology
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#A0AEC0]">
            Ethereum phishing operations exploit pseudonymous accounts, rapid fund splitting, and
            short-lived collector contracts. Address-level heuristics fail when accounts rotate
            rapidly. ChainGuard models wallet interactions as a directed, weighted temporal graph to
            capture structural centrality, burst cadence, and 1-hop/2-hop neighbourhood risk
            exposure.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/project" className="text-xs font-medium text-[#3978F6] hover:underline">
              Read full project brief →
            </Link>
            <Link href="/datasets" className="text-xs font-medium text-[#21C7D9] hover:underline">
              Inspect verified datasets →
            </Link>
          </div>
        </article>

        <article className="rounded-[4px] border border-[#25344B] bg-[#101827] p-5">
          <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
            MODEL OVERVIEW
          </div>
          <h2 className="mt-1 text-base font-semibold text-[#F3F6FC]">
            Supervised baselines & optional graph neural networks
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#A0AEC0]">
            The classification pipeline benchmarks <strong className="text-[#F3F6FC]">Random Forest</strong>{' '}
            and <strong className="text-[#F3F6FC]">XGBoost</strong> on engineered transaction,
            structural, and temporal features, alongside an optional{' '}
            <strong className="text-[#F3F6FC]">Graph Convolutional Network (GCN)</strong>. Evaluation
            metrics are displayed strictly from verified training runs—never fabricated.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/models" className="text-xs font-medium text-[#3978F6] hover:underline">
              Open evaluation workspace →
            </Link>
          </div>
        </article>
      </section>

      <section className="rounded-[4px] border border-[#25344B] bg-[#101827] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
              TECHNICAL METHODOLOGY
            </div>
            <h2 className="mt-0.5 text-base font-semibold text-[#F3F6FC]">
              End-to-end detection architecture
            </h2>
          </div>
          <Link href="/methodology" className="text-xs font-medium text-[#3978F6] hover:underline">
            Detailed 7-stage protocol →
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {PIPELINE_STEPS.map((step, i) => (
            <div
              key={step}
              className="relative rounded border border-[#25344B] bg-[#080D18] p-3"
            >
              <div className="font-mono text-[10px] text-[#3978F6]">
                STAGE {String(i + 1).padStart(2, '0')}
              </div>
              <div className="mt-1 text-xs font-semibold text-[#F3F6FC]">{step}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col justify-between gap-4 rounded-[4px] border border-[#25344B] border-l-2 border-l-[#3978F6] bg-[#101827] p-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <StatusPill tone="amber">ILLUSTRATIVE DEMO MODE</StatusPill>
          <span className="text-xs text-[#A0AEC0]">
            Explore an interactive wallet investigation & Cytoscape graph sample using verified
            Forta address <code className="font-mono text-[#F3F6FC]">{SAMPLE_DEMO_ADDRESS.slice(0, 12)}…</code>
          </span>
        </div>
        <Link
          href={`/investigate?address=${encodeURIComponent(SAMPLE_DEMO_ADDRESS)}&sample=1`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded border border-[#25344B] bg-[#142033] px-3 py-1.5 text-xs font-medium text-[#F3F6FC] hover:border-[#3978F6]"
        >
          Open sample investigation <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </section>
    </div>
  )
}