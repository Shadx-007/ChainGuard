'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { useRouter, useSearchParams } from 'next/navigation'
import { LockKeyhole, Network, Plus, Save } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatusPill } from '@/components/ui/StatusPill'
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { GraphToolbar, type GraphLayoutMode } from '@/components/graph/GraphToolbar'
import { GraphLegend } from '@/components/graph/GraphLegend'
import { NodeInspector } from '@/components/graph/NodeInspector'
import { EdgeInspector } from '@/components/graph/EdgeInspector'
import type { TransactionGraphHandle } from '@/components/graph/TransactionGraph'
import { ILLUSTRATIVE_GRAPH } from '@/lib/data/demo-samples'
import { apiClient } from '@/lib/api/client'
import { useAuth } from '@/lib/auth/auth-context'
import { useAppContext } from '@/components/providers/app-providers'
import type { GraphEdgeData, GraphNodeData, WalletGraphResponse } from '@/types/api'

const TransactionGraph = dynamic(
  () => import('@/components/graph/TransactionGraph').then((m) => m.TransactionGraph),
  { ssr: false, loading: () => <LoadingSkeleton rows={6} /> },
)

function NetworkExplorerContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { isAuthenticated, saveNetworkInvestigation } = useAuth()
  const { pushToast } = useAppContext()

  const graphRef = useRef<TransactionGraphHandle | null>(null)
  const [graphData, setGraphData] = useState<WalletGraphResponse | null>(null)
  const [hiddenNodeIds, setHiddenNodeIds] = useState<string[]>([])
  const [layout, setLayout] = useState<GraphLayoutMode>('cose')
  const [searchQuery, setSearchQuery] = useState('')
  const [minEth, setMinEth] = useState('0')
  const [timeFilter, setTimeFilter] = useState('all')
  const [selectedNode, setSelectedNode] = useState<GraphNodeData | null>(null)
  const [selectedEdge, setSelectedEdge] = useState<GraphEdgeData | null>(null)
  const [expandedCount, setExpandedCount] = useState(0)

  useEffect(() => {
    const addr = searchParams.get('address')
    const sample = searchParams.get('sample')
    if (sample === '1') {
      setGraphData(ILLUSTRATIVE_GRAPH)
      return
    }
    if (addr) {
      void apiClient.getWalletGraph(addr).then((res) => {
        if (res) setGraphData(res)
      })
    }
  }, [searchParams])

  const filteredGraph = useMemo(() => {
    if (!graphData) return { nodes: [], edges: [] }
    const threshold = Math.max(0, Number(minEth) || 0)
    const visibleNodeSet = new Set(
      graphData.nodes.filter((n) => !hiddenNodeIds.includes(n.id)).map((n) => n.id),
    )

    const edges = graphData.edges.filter((e) => {
      if (!visibleNodeSet.has(e.source) || !visibleNodeSet.has(e.target)) return false
      if (e.totalEth < threshold) return false
      if (timeFilter === 'recent-7d' && !e.latestObserved.includes('2023-03-28') && !e.latestObserved.includes('2023-03-29') && !e.latestObserved.includes('2023-04-')) {
        return false
      }
      if (timeFilter === 'early' && !e.firstObserved.includes('2023-03-1')) {
        return false
      }
      return true
    })

    const nodes = graphData.nodes.filter((n) => visibleNodeSet.has(n.id))
    return { nodes, edges }
  }, [graphData, hiddenNodeIds, minEth, timeFilter])

  const handleReset = useCallback(() => {
    setHiddenNodeIds([])
    setMinEth('0')
    setTimeFilter('all')
    setSearchQuery('')
    setSelectedNode(null)
    setSelectedEdge(null)
    graphRef.current?.resetHighlight()
    graphRef.current?.fit()
  }, [])

  const handleExpandNeighbours = useCallback(() => {
    if (!selectedNode || !graphData) return
    if (graphData.source === 'illustrative-demo') {
      if (expandedCount >= 1) {
        pushToast({
          title: 'Demo neighbourhood limit reached',
          description: 'Connect FastAPI + Etherscan V2 to expand arbitrary k-hop blockchain neighbours.',
          tone: 'info',
        })
        return
      }
      const extraNode: GraphNodeData = {
        id: '0x77aa11bb22cc33dd44ee55ff0011223344556677',
        address: '0x77aa11bb22cc33dd44ee55ff0011223344556677',
        label: '0x77aa…6677',
        category: 'unknown',
        riskProbability: 0.49,
        incomingDegree: 1,
        outgoingDegree: 1,
        transactionCount: 5,
        totalEth: 3.6,
        connectedWalletCount: 2,
        lastObserved: '2023-04-01 10:12 UTC',
      }
      const extraEdge: GraphEdgeData = {
        id: `e_exp_${Date.now()}`,
        source: selectedNode.id,
        target: extraNode.id,
        transactionCount: 2,
        totalEth: 3.6,
        txHashes: ['0xaa11bb22cc33dd44ee55ff00112233445566778899aabbccddeeff0011223344'],
        firstObserved: '2023-03-30 10:12 UTC',
        latestObserved: '2023-04-01 10:12 UTC',
      }
      setGraphData({
        ...graphData,
        nodes: [...graphData.nodes, extraNode],
        edges: [...graphData.edges, extraEdge],
      })
      setExpandedCount((c) => c + 1)
      pushToast({
        title: '1-hop neighbour expanded (Demo)',
        description: `Added illustrative counterparty ${extraNode.label}.`,
        tone: 'info',
      })
      return
    }
    pushToast({
      title: 'Live expansion requires FastAPI',
      description: 'Connect the Python graph service to expand live neighbours.',
      tone: 'warning',
    })
  }, [expandedCount, graphData, pushToast, selectedNode])

  const handleSaveGraph = () => {
    if (!graphData) return
    if (!isAuthenticated) {
      pushToast({
        title: 'Sign in required',
        description: 'Private graph investigations require researcher authentication.',
        tone: 'warning',
      })
      router.push('/login?next=/network')
      return
    }
    saveNetworkInvestigation({
      title: `Graph · ${graphData.rootAddress?.slice(0, 10) ?? 'Cluster'}`,
      rootAddress: graphData.rootAddress ?? 'Cluster',
      createdAt: new Date().toISOString(),
      nodeCount: filteredGraph.nodes.length,
      edgeCount: filteredGraph.edges.length,
      notes: `Saved ${layout} view with min ETH >= ${minEth}`,
      graph: graphData,
    })
    pushToast({
      title: 'Private graph saved',
      description: 'Accessible under Workspace → Private Graphs.',
      tone: 'success',
    })
  }

  const downloadBlob = (content: string, filename: string, type: string) => {
    const url = URL.createObjectURL(new Blob([content], { type }))
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="INTERACTIVE TOPOLOGY · CYTOSCAPE.JS"
        title="Transaction Network Explorer"
        description="Inspect directed wallet relationships, cluster structure, and transfer volume. Drag nodes, zoom/pan, and select any node or edge."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone={graphData?.source === 'live-backend' ? 'green' : 'amber'}>
              {graphData
                ? graphData.source === 'live-backend'
                  ? 'LIVE GRAPH'
                  : 'ILLUSTRATIVE DEMO GRAPH'
                : 'NO GRAPH LOADED'}
            </StatusPill>
            {!graphData && (
              <button
                type="button"
                onClick={() => setGraphData(ILLUSTRATIVE_GRAPH)}
                className="inline-flex items-center gap-1.5 rounded bg-[#3978F6] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2b66df]"
              >
                <Plus className="h-3.5 w-3.5" /> Load Illustrative Network
              </button>
            )}
            {graphData && (
              <button
                type="button"
                onClick={handleSaveGraph}
                className="inline-flex items-center gap-1.5 rounded border border-[#25344B] bg-[#101827] px-3 py-1.5 text-xs font-medium text-[#F3F6FC] hover:border-[#3978F6]"
              >
                {isAuthenticated ? <Save className="h-3.5 w-3.5 text-[#22C58B]" /> : <LockKeyhole className="h-3.5 w-3.5 text-[#718096]" />}
                Save Private Graph
              </button>
            )}
          </div>
        }
      />

      {!graphData ? (
        <EmptyState
          icon={Network}
          title="No transaction network loaded"
          description="Connect the FastAPI + NetworkX backend to inspect live k-hop Ethereum subgraphs, or load the clearly labeled illustrative demo network to test all graph controls."
          action={
            <button
              type="button"
              onClick={() => setGraphData(ILLUSTRATIVE_GRAPH)}
              className="rounded bg-[#3978F6] px-4 py-2 text-xs font-medium text-white hover:bg-[#2b66df]"
            >
              Load Illustrative Demo Network
            </button>
          }
        />
      ) : (
        <>
          <GraphToolbar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            minEth={minEth}
            onMinEthChange={setMinEth}
            timeFilter={timeFilter}
            onTimeFilterChange={setTimeFilter}
            layout={layout}
            onLayoutChange={setLayout}
            onFit={() => graphRef.current?.fit()}
            onReset={handleReset}
            onExportPng={() => {
              const dataUrl = graphRef.current?.exportPng()
              if (!dataUrl) return
              const a = document.createElement('a')
              a.href = dataUrl
              a.download = 'chainguard-network-graph.png'
              a.click()
              pushToast({ title: 'Exported PNG graph snapshot', tone: 'success' })
            }}
            onExportSvg={() => {
              const svg = graphRef.current?.exportSvg()
              if (!svg) return
              downloadBlob(svg, 'chainguard-network-graph.svg', 'image/svg+xml')
              pushToast({ title: 'Exported SVG vector graph', tone: 'success' })
            }}
            onDownloadJson={() => {
              downloadBlob(
                JSON.stringify({ source: graphData.source, ...filteredGraph }, null, 2),
                'chainguard-network-graph.json',
                'application/json',
              )
              pushToast({ title: 'Downloaded graph JSON dataset', tone: 'success' })
            }}
          />

          <div className="grid overflow-hidden rounded-[4px] border border-[#25344B] bg-[#101827] lg:grid-cols-[1fr_290px]">
            <div className="relative">
              <TransactionGraph
                ref={graphRef}
                nodes={filteredGraph.nodes}
                edges={filteredGraph.edges}
                layout={layout}
                searchQuery={searchQuery}
                onSelectNode={setSelectedNode}
                onSelectEdge={setSelectedEdge}
              />

              <div className="absolute top-3 right-3 flex flex-col overflow-hidden rounded border border-[#25344B] bg-[#101827]/95">
                <button
                  type="button"
                  onClick={() => graphRef.current?.zoomIn()}
                  aria-label="Zoom in"
                  className="grid h-7 w-7 place-items-center border-b border-[#25344B] text-sm text-[#A0AEC0] hover:bg-[#1B2940] hover:text-[#F3F6FC]"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => graphRef.current?.zoomOut()}
                  aria-label="Zoom out"
                  className="grid h-7 w-7 place-items-center text-sm text-[#A0AEC0] hover:bg-[#1B2940] hover:text-[#F3F6FC]"
                >
                  −
                </button>
              </div>

              <div className="absolute bottom-3 left-3 rounded border border-[#25344B] bg-[#080D18]/90 px-2.5 py-1 font-mono text-[10px] text-[#A0AEC0]">
                {filteredGraph.nodes.length} nodes · {filteredGraph.edges.length} directed edges ·
                Layout: {layout}
              </div>
            </div>

            <aside className="flex flex-col border-t border-[#25344B] bg-[#101827] lg:border-t-0 lg:border-l">
              {selectedEdge ? (
                <EdgeInspector edge={selectedEdge} />
              ) : (
                <NodeInspector
                  node={selectedNode}
                  onHighlightIncoming={() =>
                    selectedNode && graphRef.current?.highlightIncoming(selectedNode.id)
                  }
                  onHighlightOutgoing={() =>
                    selectedNode && graphRef.current?.highlightOutgoing(selectedNode.id)
                  }
                  onExpandNeighbours={handleExpandNeighbours}
                  onHideNode={() => {
                    if (!selectedNode) return
                    setHiddenNodeIds((prev) => [...prev, selectedNode.id])
                    setSelectedNode(null)
                  }}
                  onCopyAddress={(addr) => {
                    void navigator.clipboard?.writeText(addr)
                    pushToast({ title: 'Address copied', description: addr, tone: 'info' })
                  }}
                />
              )}
            </aside>
          </div>

          <GraphLegend note={graphData.note} />
        </>
      )}
    </div>
  )
}

export default function NetworkPage() {
  return (
    <Suspense fallback={<LoadingSkeleton rows={6} />}>
      <NetworkExplorerContent />
    </Suspense>
  )
}