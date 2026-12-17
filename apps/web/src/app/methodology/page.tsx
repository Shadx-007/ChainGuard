'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, BookOpen, ChevronDown, ExternalLink, ShieldCheck } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'

const STEPS = [
  {
    step: '01',
    title: 'Step 1: Data Collection',
    summary: 'Retrieve Ethereum transactions and independently sourced labelled wallet registries.',
    detail:
      'Normal and internal ETH transactions are queried via Etherscan API V2 / Ethereum RPC nodes. Verified phishing labels are ingested from Forta Network / Luabase Etherscan tags and academic benchmarks (e.g., XBlock Ethereum Phishing Datasets), preserving retrieval timestamps, license metadata, and source citations.',
  },
  {
    step: '02',
    title: 'Step 2: Data Preprocessing',
    summary: 'Clean records, normalize Wei/ETH values, remove duplicates, and validate labels.',
    detail:
      'All hexadecimal addresses are normalized to lowercase 42-character strings. Zero-value/failed contract calls are separated from value-bearing transfers, duplicate transaction hashes are deduplicated, and label conflicts (e.g., smart contract vs EOA tags) are flagged before graph construction.',
  },
  {
    step: '03',
    title: 'Step 3: Transaction Graph Construction',
    summary: 'Represent wallet addresses as nodes and transfers as directed, weighted edges.',
    detail:
      'Using NetworkX, we construct a directed multigraph/aggregated digraph G = (V, E) where vertices represent Ethereum accounts and directed edges carry cumulative ETH volume, transaction count, first-seen timestamp, and latest-seen timestamp. Strict prediction-time cutoffs are enforced to prevent temporal leakage.',
  },
  {
    step: '04',
    title: 'Step 4: Feature Engineering',
    summary: 'Extract graph topology, transaction behaviour, temporal cadence, and neighbourhood features.',
    detail:
      'Features span four families: (1) Structural: in-degree, out-degree, PageRank, betweenness centrality, local clustering coefficient; (2) Transaction: total/mean/max incoming & outgoing ETH, unique senders/receivers; (3) Temporal: active lifespan, transfer frequency, inter-transaction delay; (4) Neighbourhood: 1-hop risky-neighbour ratio computed strictly on training-known labels.',
  },
  {
    step: '05',
    title: 'Step 5: Machine Learning',
    summary: 'Train Random Forest, XGBoost baselines, and optional Graph Convolutional Network (GCN).',
    detail:
      'Tabular baselines (Scikit-learn Random Forest with balanced class weights; XGBoost with scale_pos_weight) are trained alongside an optional 2-layer PyTorch Geometric GCN over node-feature ego graphs. Hyperparameters and random seeds are logged per experiment.',
  },
  {
    step: '06',
    title: 'Step 6: Evaluation',
    summary: 'Evaluate under class imbalance using precision, recall, F1-score, ROC-AUC, and PR-AUC.',
    detail:
      'Because phishing accounts represent a small minority of Ethereum addresses, accuracy alone is misleading. Models are evaluated primarily on PR-AUC, F1-score, precision@k, confusion matrices, ablation studies (Transaction vs Graph vs Combined + Temporal), and chronological time-based splits.',
  },
  {
    step: '07',
    title: 'Step 7: Deployment',
    summary: 'Integrate versioned models into a FastAPI + Next.js forensic investigation platform.',
    detail:
      'Trained pipelines are served through a typed FastAPI REST API consumed by the Next.js App Router frontend. Every prediction surfaces feature attributions, threshold context, data coverage, and provenance warnings so analysts treat ML outputs as decision support.',
  },
]

const REFERENCES = [
  {
    group: 'Research Papers',
    items: [
      {
        title: 'Chen et al. — Phishing Scams Detection in Ethereum Transaction Network (ACM TOIT / XBlock)',
        url: 'https://dl.acm.org/doi/10.1145/3398071',
      },
      {
        title: 'Wu et al. — Who Are the Phishers? Phishing Scam Detection on Ethereum via Network Embedding (IEEE TSMC)',
        url: 'https://ieeexplore.ieee.org/document/9171550',
      },
      {
        title: 'Kipf & Welling — Semi-Supervised Classification with Graph Convolutional Networks (ICLR 2017)',
        url: 'https://arxiv.org/abs/1609.02907',
      },
    ],
  },
  {
    group: 'Dataset References',
    items: [
      {
        title: 'Forta Network — Labelled Web3 Phishing & Malicious Address Datasets',
        url: 'https://github.com/forta-network/labelled-datasets',
      },
      {
        title: 'XBlock — Blockchain Intelligence Datasets (Ethereum Phishing Transactions)',
        url: 'https://xblock.pro/',
      },
    ],
  },
  {
    group: 'Technical & API Documentation',
    items: [
      {
        title: 'Ethereum Developer Documentation — Accounts & Transactions',
        url: 'https://ethereum.org/developers/docs/',
      },
      {
        title: 'Etherscan API V2 Documentation',
        url: 'https://docs.etherscan.io/',
      },
      {
        title: 'Scikit-learn Model Evaluation & Metrics Documentation',
        url: 'https://scikit-learn.org/stable/modules/model_evaluation.html',
      },
      {
        title: 'XGBoost Documentation',
        url: 'https://xgboost.readthedocs.io/',
      },
      {
        title: 'NetworkX Centrality & Graph Algorithms Reference',
        url: 'https://networkx.org/documentation/stable/reference/algorithms/centrality.html',
      },
      {
        title: 'PyTorch Geometric (PyG) Documentation',
        url: 'https://pytorch-geometric.readthedocs.io/',
      },
    ],
  },
]

export default function MethodologyPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="ACADEMIC RESEARCH PROTOCOL"
        title="Methodology & Verifiable References"
        description="End-to-end pipeline specification, feature definitions, temporal leakage controls, and verifiable academic & engineering sources."
      />

      <div className="flex items-start gap-3 rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded border border-[#2B4779] bg-[#121F39] text-[#3978F6]">
          <BookOpen className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-xs font-semibold text-[#F3F6FC]">Scientific reproducibility standard</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#A0AEC0]">
            Every reported score must trace back to a specific dataset snapshot, prediction-time
            cutoff, train/validation/test split, and feature schema version. Unverified claims and
            illustrative samples are strictly segregated from empirical findings.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-2.5">
          {STEPS.map((s, idx) => {
            const isOpen = openIdx === idx
            return (
              <article
                key={s.step}
                className="rounded-[4px] border border-[#25344B] bg-[#101827]"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left"
                >
                  <span className="font-mono text-xs text-[#3978F6]">{s.step}</span>
                  <div className="flex-1">
                    <div className="text-xs font-semibold text-[#F3F6FC]">{s.title}</div>
                    <div className="text-[11px] text-[#718096]">{s.summary}</div>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 text-[#718096] transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-[#1B2940] px-4 py-3 text-xs leading-relaxed text-[#A0AEC0]">
                    {s.detail}
                  </div>
                )}
              </article>
            )
          })}
        </div>

        <aside className="space-y-4">
          {REFERENCES.map((group) => (
            <div
              key={group.group}
              className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4"
            >
              <div className="font-mono text-[10px] tracking-wider text-[#718096] uppercase">
                {group.group}
              </div>
              <div className="mt-2.5 divide-y divide-[#1B2940]">
                {group.items.map((item) => (
                  <a
                    key={item.title}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-2 py-2.5 text-xs text-[#85AAFF] hover:text-[#F3F6FC]"
                  >
                    <span>{item.title}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#718096]" />
                  </a>
                ))}
              </div>
            </div>
          ))}

          <div className="rounded-[4px] border border-[#25344B] bg-[#101827] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F3F6FC]">
              <ShieldCheck className="h-4 w-4 text-[#22C58B]" /> Methodological Limitations
            </div>
            <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[11px] text-[#A0AEC0]">
              <li>On-chain topology alone cannot prove real-world identity or legal intent.</li>
              <li>Public phishing labels may suffer reporting delay or incomplete coverage.</li>
              <li>High class imbalance requires PR-AUC evaluation over raw accuracy.</li>
            </ul>
            <Link
              href="/project"
              className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#3978F6] hover:underline"
            >
              View institutional project brief <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}