import Link from 'next/link'
import { BookOpen, Hexagon, Shield } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatusPill } from '@/components/ui/StatusPill'

const SECTIONS = [
  {
    title: 'Abstract',
    body: 'ChainGuard investigates how directed Ethereum transaction graph features, temporal transfer cadence, and supervised/graph machine learning models can surface phishing-associated wallet addresses. The platform enforces strict separation between verified historical labels, live blockchain observations, and probabilistic ML signals.',
  },
  {
    title: 'Problem Statement',
    body: 'Phishing campaigns on Ethereum siphon millions in ETH and tokens through disposable collector addresses, approval drainers, and multi-hop laundering chains. Traditional rule-based blocklists lag behind newly deployed scam addresses, while naive ML classifiers fail when trained without graph context or chronological validation.',
  },
  {
    title: 'Objectives',
    body: '(1) Construct a directed, weighted Ethereum transaction graph from verified ledger and label sources; (2) Engineer structural, behavioural, temporal, and neighbourhood features; (3) Benchmark Random Forest, XGBoost, and optional GCN models under time-based splits; (4) Deliver an explainable analyst web application.',
  },
  {
    title: 'Existing System',
    body: 'Existing block explorers and public scam trackers rely predominantly on post-incident community reporting and static address lists. They provide limited multi-hop graph visibility, sparse behavioural feature attribution, and rarely expose reproducible ML evaluation artifacts.',
  },
  {
    title: 'Proposed System',
    body: 'ChainGuard integrates a Next.js App Router threat-intelligence frontend with a Python FastAPI ML & NetworkX graph backend. Public users can inspect wallet risk, explore Cytoscape transaction graphs, and verify dataset provenance without login, while authenticated researchers manage saved investigations, experiments, and reports.',
  },
  {
    title: 'Scope',
    body: 'Focused on Ethereum Mainnet (ChainId 1) externally owned accounts (EOAs) and phishing-associated collector contracts using Etherscan API V2 and Forta/XBlock labelled registries. Predictions serve as decision-support risk indicators.',
  },
  {
    title: 'Methodology',
    body: 'Seven-stage reproducible pipeline: Data Collection → Preprocessing → Graph Construction → Feature Engineering → ML Classification (Random Forest, XGBoost, optional GCN) → Imbalance-Aware & Temporal Evaluation → FastAPI/Next.js Deployment.',
  },
  {
    title: 'System Architecture',
    body: 'Presentation Layer: Next.js (App Router), TypeScript, Tailwind CSS, Recharts, Cytoscape.js, TanStack Table. Application API: Python FastAPI, Pydantic. Analytics & ML: NetworkX, Scikit-learn, XGBoost, PyTorch Geometric, Pandas, NumPy. Persistence: PostgreSQL / Supabase & Object Storage.',
  },
  {
    title: 'Expected Outcomes',
    body: 'An academically defensible, deployment-ready blockchain threat-intelligence prototype demonstrating measurable lift from combining graph centrality and temporal features over raw transaction totals alone.',
  },
  {
    title: 'Limitations',
    body: 'Detection coverage depends on Etherscan API availability, historical label completeness, and chosen observation windows. Mixing services, shared exchange deposit wallets, and novel zero-day drainer topologies remain challenging edge cases.',
  },
  {
    title: 'Future Enhancements',
    body: 'Cross-chain L2 expansion (Arbitrum, Optimism, Base), ERC-20/ERC-721 approval-event graph edges, continual temporal adaptation (inspired by ARTEMIS), and calibrated SHAP/GNNExplainer attributions.',
  },
]

export default function ProjectPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="INSTITUTIONAL RESEARCH BRIEF · DSCE"
        title="Project Overview"
        description="Ethereum Phishing Account Detection Using Transaction Graph Features and Machine Learning."
      />

      <section className="flex flex-col justify-between gap-4 rounded-[4px] border border-[#25344B] bg-[#101827] p-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded border border-[#2B4779] bg-[#121F39] text-[#3978F6]">
            <Hexagon className="h-5 w-5" />
            <span className="font-mono text-[8px] font-bold">DSCE</span>
          </div>
          <div>
            <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
              DEPARTMENT OF COMPUTER SCIENCE AND ENGINEERING
            </div>
            <h2 className="mt-0.5 text-base font-semibold text-[#F3F6FC]">
              Dayananda Sagar College of Engineering
            </h2>
            <p className="mt-0.5 text-xs text-[#A0AEC0]">
              Academic Year 2026–2027 · Cybersecurity / Blockchain Security
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusPill tone="cyan">SDG 16 · TARGET 16.4</StatusPill>
          <StatusPill tone="green">SDG 9 · INFRASTRUCTURE</StatusPill>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-3">
          {SECTIONS.map((s) => (
            <article
              key={s.title}
              className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4"
            >
              <div className="font-mono text-[10px] tracking-wider text-[#3978F6] uppercase">
                PROJECT SPECIFICATION
              </div>
              <h3 className="mt-1 text-sm font-semibold text-[#F3F6FC]">{s.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A0AEC0]">{s.body}</p>
            </article>
          ))}
        </div>

        <aside className="space-y-4">
          <div className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
            <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
              METADATA
            </div>
            <dl className="mt-3 divide-y divide-[#1B2940] text-xs">
              {[
                ['Working Product', 'ChainGuard'],
                ['Institution', 'Dayananda Sagar College of Engineering'],
                ['Department', 'Computer Science and Engineering'],
                ['Academic Year', '2026–2027'],
                ['Domain', 'Cybersecurity / Blockchain Security'],
                ['SDG Alignment', 'SDG 16 (Target 16.4) & SDG 9'],
              ].map(([k, v]) => (
                <div key={k} className="py-2.5">
                  <dt className="text-[11px] text-[#718096]">{k}</dt>
                  <dd className="mt-0.5 font-medium text-[#F3F6FC]">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
            <div className="flex items-center gap-2 font-mono text-[10px] tracking-wider text-[#718096] uppercase">
              <Shield className="h-3.5 w-3.5 text-[#21C7D9]" /> ARCHITECTURE STACK
            </div>
            <dl className="mt-3 divide-y divide-[#1B2940] text-xs">
              {[
                ['Frontend', 'Next.js App Router · TypeScript · Tailwind'],
                ['Visualizations', 'Cytoscape.js · Recharts · TanStack Table'],
                ['Backend API', 'Python · FastAPI · Pydantic'],
                ['ML & Graph', 'Scikit-learn · XGBoost · NetworkX · PyG'],
                ['Storage & Auth', 'PostgreSQL · Supabase Auth · Object Storage'],
              ].map(([k, v]) => (
                <div key={k} className="py-2">
                  <dt className="text-[11px] text-[#718096]">{k}</dt>
                  <dd className="mt-0.5 font-mono text-[11px] text-[#F3F6FC]">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <Link
            href="/methodology"
            className="flex w-full items-center justify-center gap-2 rounded border border-[#25344B] bg-[#101827] px-4 py-2.5 text-xs font-medium text-[#F3F6FC] hover:border-[#3978F6]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#3978F6]" /> View Methodology & References
          </Link>
        </aside>
      </div>
    </div>
  )
}