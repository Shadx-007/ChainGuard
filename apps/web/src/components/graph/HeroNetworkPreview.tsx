'use client'

import { motion } from 'framer-motion'

const NODES = [
  { id: 'n0', x: 14, y: 48, type: 'ordinary', label: '0x4b12…a770' },
  { id: 'n1', x: 26, y: 26, type: 'ordinary', label: '0x2a88…1122' },
  { id: 'n2', x: 28, y: 72, type: 'ordinary', label: '0x6c77…4455' },
  { id: 'n3', x: 44, y: 46, type: 'unknown', label: '0x9e44…2233' },
  { id: 'n4', x: 52, y: 20, type: 'ordinary', label: '0x1a90…e210' },
  { id: 'n5', x: 58, y: 47, type: 'phishing', label: '0x0000…7865' },
  { id: 'n6', x: 74, y: 28, type: 'phishing', label: '0x80d7…0e93' },
  { id: 'n7', x: 76, y: 69, type: 'unknown', label: '0x3d99…6677' },
  { id: 'n8', x: 88, y: 46, type: 'legitimate', label: 'Exchange Hot' },
] as const

const EDGES: [number, number, boolean][] = [
  [0, 3, false],
  [1, 3, false],
  [2, 3, false],
  [3, 5, true],
  [4, 5, true],
  [2, 5, false],
  [5, 6, true],
  [5, 7, false],
  [6, 8, false],
  [7, 8, false],
]

const COLOR_MAP = {
  ordinary: '#3978F6',
  phishing: '#F05267',
  unknown: '#F5A623',
  legitimate: '#22C58B',
}

export function HeroNetworkPreview() {
  return (
    <div className="relative h-full min-h-[300px] overflow-hidden bg-[#0A1321]">
      <div
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          backgroundImage:
            'linear-gradient(#19283C 1px, transparent 1px), linear-gradient(90deg, #19283C 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      <div className="absolute top-3 left-3 z-10 font-mono text-[10px] tracking-wider text-[#718096]">
        TRANSACTION GRAPH TOPOLOGY · ILLUSTRATIVE SAMPLE
      </div>

      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid meet"
        className="relative z-0 h-full w-full p-4"
        aria-label="Illustrative Ethereum transaction network graph"
      >
        <defs>
          <marker
            id="hero-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="3.5"
            markerHeight="3.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#46617F" />
          </marker>
          <marker
            id="hero-arrow-risk"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="3.5"
            markerHeight="3.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#F05267" />
          </marker>
        </defs>

        {EDGES.map(([a, b, isRisk], idx) => {
          const n1 = NODES[a]
          const n2 = NODES[b]
          return (
            <motion.line
              key={idx}
              x1={n1.x}
              y1={n1.y}
              x2={n2.x}
              y2={n2.y}
              stroke={isRisk ? '#F05267' : '#3C5470'}
              strokeWidth={isRisk ? 0.45 : 0.28}
              strokeOpacity={isRisk ? 0.85 : 0.65}
              markerEnd={isRisk ? 'url(#hero-arrow-risk)' : 'url(#hero-arrow)'}
              initial={{ pathLength: 0.2, opacity: 0.4 }}
              animate={{ pathLength: 1, opacity: isRisk ? 0.9 : 0.7 }}
              transition={{ duration: 1.2, delay: idx * 0.05 }}
            />
          )
        })}

        {NODES.map((n, idx) => {
          const isPhishing = n.id === 'n5'
          const fill = COLOR_MAP[n.type]
          return (
            <motion.g
              key={n.id}
              animate={{
                y: idx % 2 === 0 ? [0, -0.8, 0] : [0, 0.8, 0],
              }}
              transition={{
                duration: 4.5 + idx * 0.3,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            >
              {isPhishing && (
                <motion.circle
                  cx={n.x}
                  cy={n.y}
                  r={4.2}
                  fill="none"
                  stroke="#F05267"
                  strokeWidth={0.35}
                  animate={{ r: [3.6, 5.1, 3.6], opacity: [0.65, 0.2, 0.65] }}
                  transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                />
              )}
              <circle
                cx={n.x}
                cy={n.y}
                r={isPhishing ? 2.3 : 1.5}
                fill={fill}
                stroke="#0A1321"
                strokeWidth={0.35}
              />
              <text
                x={n.x}
                y={n.y + (isPhishing ? 4.8 : 3.8)}
                textAnchor="middle"
                fill="#A0AEC0"
                fontSize="2.2"
                fontFamily="var(--font-ibm-plex-mono), monospace"
              >
                {n.label}
              </text>
            </motion.g>
          )
        })}
      </svg>

      {/* Flagged cluster callout */}
      <div className="absolute right-4 top-11 rounded-[3px] border border-[#63303A] bg-[#101827]/95 px-2.5 py-1.5 shadow-lg">
        <div className="font-mono text-[9px] tracking-wider text-[#F05267]">SUSPICIOUS HUB</div>
        <div className="font-mono text-[10px] font-medium text-[#F3F6FC]">Fake_Phishing3901</div>
        <div className="text-[9px] text-[#A0AEC0]">High fan-in · sweep motif</div>
      </div>

      {/* Bottom Legend */}
      <div className="absolute inset-x-3 bottom-2.5 flex flex-wrap items-center justify-between gap-2 rounded border border-[#1B2940] bg-[#080D18]/90 px-2.5 py-1.5 font-mono text-[9px] text-[#A0AEC0]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#3978F6]" /> Ordinary
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#F05267]" /> Phishing-associated
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#F5A623]" /> Unknown
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#22C58B]" /> Legitimate
          </span>
        </div>
        <span className="text-[#718096]">2-HOP EGO GRAPH</span>
      </div>
    </div>
  )
}