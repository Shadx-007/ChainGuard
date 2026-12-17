'use client'

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import cytoscape, { type Core } from 'cytoscape'
import type { GraphEdgeData, GraphNodeData } from '@/types/api'
import type { GraphLayoutMode } from '@/components/graph/GraphToolbar'

export interface TransactionGraphHandle {
  zoomIn: () => void
  zoomOut: () => void
  fit: () => void
  resetHighlight: () => void
  highlightIncoming: (nodeId: string) => void
  highlightOutgoing: (nodeId: string) => void
  exportPng: () => string | null
  exportSvg: () => string | null
}

const NODE_COLORS: Record<GraphNodeData['category'], { bg: string; border: string }> = {
  ordinary: { bg: '#3978F6', border: '#85AAFF' },
  phishing: { bg: '#F05267', border: '#FFB1BA' },
  unknown: { bg: '#F5A623', border: '#FFDC9C' },
  legitimate: { bg: '#22C58B', border: '#7EE8C0' },
}

export const TransactionGraph = forwardRef<
  TransactionGraphHandle,
  {
    nodes: GraphNodeData[]
    edges: GraphEdgeData[]
    layout: GraphLayoutMode
    searchQuery: string
    onSelectNode: (node: GraphNodeData | null) => void
    onSelectEdge: (edge: GraphEdgeData | null) => void
  }
>(function TransactionGraph(
  { nodes, edges, layout, searchQuery, onSelectNode, onSelectEdge },
  ref,
) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const cyRef = useRef<Core | null>(null)

  useEffect(() => {
    if (!containerRef.current) return

    const elements = [
      ...nodes.map((n) => ({
        data: {
          id: n.id,
          label: n.label,
          category: n.category,
          bgColor: NODE_COLORS[n.category].bg,
          borderColor: NODE_COLORS[n.category].border,
          size: n.category === 'phishing' ? 38 : 28,
          raw: n,
        },
      })),
      ...edges.map((e) => ({
        data: {
          id: e.id,
          source: e.source,
          target: e.target,
          label: `${e.totalEth.toFixed(1)} ETH (${e.transactionCount})`,
          width: Math.min(5.5, Math.max(1.5, Math.log2(e.totalEth + 1) * 1.3)),
          raw: e,
        },
      })),
    ]

    const cy = cytoscape({
      container: containerRef.current,
      elements,
      minZoom: 0.35,
      maxZoom: 2.5,
      wheelSensitivity: 0.2,
      style: [
        {
          selector: 'node',
          style: {
            'background-color': 'data(bgColor)',
            'border-color': 'data(borderColor)',
            'border-width': 2,
            width: 'data(size)',
            height: 'data(size)',
            label: 'data(label)',
            color: '#F3F6FC',
            'font-family': 'IBM Plex Mono, monospace',
            'font-size': 10,
            'text-valign': 'bottom',
            'text-margin-y': 6,
            'text-background-color': '#080D18',
            'text-background-opacity': 0.85,
            'text-background-padding': '2px',
          },
        },
        {
          selector: 'edge',
          style: {
            width: 'data(width)',
            'line-color': '#3B526E',
            'target-arrow-color': '#3B526E',
            'target-arrow-shape': 'triangle',
            'curve-style': 'bezier',
            'arrow-scale': 0.9,
            label: 'data(label)',
            'font-family': 'IBM Plex Mono, monospace',
            'font-size': 8,
            color: '#A0AEC0',
            'text-rotation': 'autorotate',
            'text-background-color': '#080D18',
            'text-background-opacity': 0.8,
            'text-background-padding': '1px',
          },
        },
        {
          selector: 'node:selected',
          style: {
            'border-width': 3,
            'border-color': '#21C7D9',
          },
        },
        {
          selector: 'edge:selected',
          style: {
            'line-color': '#21C7D9',
            'target-arrow-color': '#21C7D9',
            width: 3.5,
          },
        },
        {
          selector: '.dimmed',
          style: {
            opacity: 0.18,
          },
        },
        {
          selector: '.highlighted-in',
          style: {
            'line-color': '#21C7D9',
            'target-arrow-color': '#21C7D9',
            'border-color': '#21C7D9',
            opacity: 1,
          },
        },
        {
          selector: '.highlighted-out',
          style: {
            'line-color': '#F5A623',
            'target-arrow-color': '#F5A623',
            'border-color': '#F5A623',
            opacity: 1,
          },
        },
        {
          selector: '.search-match',
          style: {
            'border-width': 4,
            'border-color': '#21C7D9',
          },
        },
      ],
      layout: {
        name: layout,
        animate: false,
        padding: 36,
      },
    })

    cy.on('tap', 'node', (evt) => {
      const raw = evt.target.data('raw') as GraphNodeData
      onSelectEdge(null)
      onSelectNode(raw)
    })

    cy.on('tap', 'edge', (evt) => {
      const raw = evt.target.data('raw') as GraphEdgeData
      onSelectNode(null)
      onSelectEdge(raw)
    })

    cy.on('tap', (evt) => {
      if (evt.target === cy) {
        onSelectNode(null)
        onSelectEdge(null)
        cy.elements().removeClass('dimmed highlighted-in highlighted-out')
      }
    })

    cyRef.current = cy

    return () => {
      cy.destroy()
      cyRef.current = null
    }
  }, [nodes, edges, layout, onSelectNode, onSelectEdge])

  useEffect(() => {
    const cy = cyRef.current
    if (!cy) return
    cy.nodes().removeClass('search-match')
    const q = searchQuery.trim().toLowerCase()
    if (!q) return
    const matched = cy.nodes().filter((n) => {
      const raw = n.data('raw') as GraphNodeData
      return (
        raw.address.toLowerCase().includes(q) ||
        raw.label.toLowerCase().includes(q) ||
        (raw.verifiedLabel ?? '').toLowerCase().includes(q)
      )
    })
    matched.addClass('search-match')
    if (matched.length > 0) {
      cy.center(matched[0])
    }
  }, [searchQuery])

  useImperativeHandle(ref, () => ({
    zoomIn: () => {
      const cy = cyRef.current
      if (!cy) return
      cy.zoom({ level: Math.min(cy.zoom() * 1.2, 2.5), renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } })
    },
    zoomOut: () => {
      const cy = cyRef.current
      if (!cy) return
      cy.zoom({ level: Math.max(cy.zoom() * 0.8, 0.35), renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } })
    },
    fit: () => {
      cyRef.current?.fit(undefined, 36)
    },
    resetHighlight: () => {
      cyRef.current?.elements().removeClass('dimmed highlighted-in highlighted-out')
    },
    highlightIncoming: (nodeId: string) => {
      const cy = cyRef.current
      if (!cy) return
      const target = cy.getElementById(nodeId)
      if (!target.length) return
      cy.elements().removeClass('dimmed highlighted-in highlighted-out').addClass('dimmed')
      const incoming = target.incomers()
      target.removeClass('dimmed')
      incoming.removeClass('dimmed').addClass('highlighted-in')
    },
    highlightOutgoing: (nodeId: string) => {
      const cy = cyRef.current
      if (!cy) return
      const target = cy.getElementById(nodeId)
      if (!target.length) return
      cy.elements().removeClass('dimmed highlighted-in highlighted-out').addClass('dimmed')
      const outgoing = target.outgoers()
      target.removeClass('dimmed')
      outgoing.removeClass('dimmed').addClass('highlighted-out')
    },
    exportPng: () => {
      const cy = cyRef.current
      if (!cy) return null
      return cy.png({ bg: '#080D18', full: true, scale: 2 })
    },
    exportSvg: () => {
      const cy = cyRef.current
      if (!cy) return null
      const box = cy.elements().boundingBox()
      const pad = 40
      const w = Math.max(400, box.w + pad * 2)
      const h = Math.max(300, box.h + pad * 2)
      const ox = -box.x1 + pad
      const oy = -box.y1 + pad

      const edgeLines = cy
        .edges()
        .map((e) => {
          const s = e.source().position()
          const t = e.target().position()
          return `<line x1="${(s.x + ox).toFixed(1)}" y1="${(s.y + oy).toFixed(1)}" x2="${(t.x + ox).toFixed(1)}" y2="${(t.y + oy).toFixed(1)}" stroke="#3B526E" stroke-width="1.5" />`
        })
        .join('\n')

      const nodeCircles = cy
        .nodes()
        .map((n) => {
          const p = n.position()
          const fill = n.data('bgColor') as string
          const label = String(n.data('label')).replace(/[<>&]/g, '')
          return `<g><circle cx="${(p.x + ox).toFixed(1)}" cy="${(p.y + oy).toFixed(1)}" r="14" fill="${fill}" stroke="#080D18" stroke-width="2" /><text x="${(p.x + ox).toFixed(1)}" y="${(p.y + oy + 26).toFixed(1)}" fill="#F3F6FC" font-size="10" font-family="monospace" text-anchor="middle">${label}</text></g>`
        })
        .join('\n')

      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#080D18"/>${edgeLines}${nodeCircles}</svg>`
    },
  }))

  return (
    <div
      ref={containerRef}
      className="h-[460px] w-full bg-[#0A1321]"
      style={{
        backgroundImage:
          'linear-gradient(#142033 1px, transparent 1px), linear-gradient(90deg, #142033 1px, transparent 1px)',
        backgroundSize: '32px 32px',
      }}
    />
  )
})