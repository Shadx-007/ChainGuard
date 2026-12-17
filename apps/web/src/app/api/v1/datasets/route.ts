import fs from 'node:fs'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { getFortaDatasetIndex } from '@/lib/data/forta-datasets'
import { buildFastApiHeaders, buildFastApiUrl } from '@/lib/api/server-proxy'
import type { DatasetProvenanceItem, DatasetsOverviewResponse } from '@/types/api'

export const runtime = 'nodejs'

export async function GET() {
  const baseUrl = process.env.FASTAPI_BASE_URL
  if (baseUrl) {
    try {
      const endpoint = new URL(`${baseUrl.replace(/\/+$/, '')}/api/v1/datasets`)
      const res = await fetch(endpoint, {
        headers: buildFastApiHeaders(),
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      })
      if (res.ok) {
        const json = await res.json()
        if (Array.isArray(json?.datasets)) {
          return NextResponse.json(json, { headers: { 'Cache-Control': 'no-store' } })
        }
      }
    } catch {
      // Fallback to local verified corpus + manifest
    }
  }

  try {
    const index = getFortaDatasetIndex()
    const overview: DatasetsOverviewResponse = {
      ...index.overview,
      datasets: [...index.overview.datasets],
    }

    const manifestPath = path.join(process.cwd(), 'data', 'metadata', 'dataset_manifest.json')
    if (fs.existsSync(manifestPath)) {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
      const fesevu = manifest?.sources?.fesevu_huggingface
      const fraudCsv = manifest?.sources?.ethereum_fraud_combined_csv
      const diam = manifest?.sources?.tommy_ding_diam_huggingface

      const extraDatasets: DatasetProvenanceItem[] = []
      if (fesevu) {
        extraDatasets.push({
          id: 'hf-fesevu-ethereum-fraud',
          name: 'fesevu/ethereum_fraud_dataset_by_activity (HuggingFace)',
          originalSource: 'HuggingFace Hub / Ethereum BigQuery + Etherscan scam labels',
          retrievalDate: String(manifest.generatedAt ?? '').slice(0, 10) || '2026-12-17',
          version: 'gnn_dataset/targets_global.parquet + edges_by_month (2015-08)',
          recordCount: Number(fesevu.targets_count ?? 0),
          uniqueAddresses: Number(fesevu.targets_count ?? 0),
          phishingCount: Number(fesevu.scam_count ?? 0),
          legitimateCount: Number(fesevu.benign_count ?? 0),
          unknownCount: 0,
          missingOrDuplicateCount: 0,
          timeRange: 'Ethereum 2015Ã¢â‚¬â€œ2025 activity corpus (cached 2015-08 edges: 31,979)',
          labelDefinition: 'is_scam (1 = scam/phishing, 0 = benign) across contracts & EOAs.',
          processingSteps: [
            'Loaded via datasets.load_dataset("fesevu/ethereum_fraud_dataset_by_activity")',
            'Indexed targets_global.parquet (114,739 accounts) & 2015-08 edge slice',
          ],
          citation: 'fesevu/ethereum_fraud_dataset_by_activity (CC-BY-4.0)',
          verifiedSource: true,
        })
        overview.totalRecords += Number(fesevu.targets_count ?? 0)
        overview.uniqueWallets += Number(fesevu.targets_count ?? 0)
        overview.phishingLabels += Number(fesevu.scam_count ?? 0)
        overview.legitimateLabels += Number(fesevu.benign_count ?? 0)
      }

      if (fraudCsv) {
        extraDatasets.push({
          id: 'ethereum-fraud-combined-csv',
          name: 'Ethereum Fraud Detection Combined (address_data_combined.csv)',
          originalSource: 'Kaggle Ethereum Fraud Dataset + Etherscan phish-hack accounts',
          retrievalDate: 'Local ML corpus',
          version: '14,155 labeled accounts Ã‚Â· 12 behavioural features',
          recordCount: Number(fraudCsv.rows ?? 0),
          uniqueAddresses: Number(fraudCsv.rows ?? 0),
          phishingCount: Number(fraudCsv.fraud_count ?? 0),
          legitimateCount: Number(fraudCsv.benign_count ?? 0),
          unknownCount: 0,
          missingOrDuplicateCount: 0,
          timeRange: 'Account-lifetime aggregated Ethereum transactions',
          labelDefinition: 'FLAG (1 = fraud/phishing account, 0 = normal account).',
          processingSteps: [
            'Engineered transaction, structural-proxy, temporal & neighbourhood features',
            'Stratified 70/10/20 split for Random Forest, XGBoost & GCN',
          ],
          citation: 'ml/Ethereum-Fraud-Detection-main (Kaggle + Etherscan)',
          verifiedSource: true,
        })
        overview.totalRecords += Number(fraudCsv.rows ?? 0)
        overview.uniqueWallets += Number(fraudCsv.rows ?? 0)
        overview.phishingLabels += Number(fraudCsv.fraud_count ?? 0)
        overview.legitimateLabels += Number(fraudCsv.benign_count ?? 0)
      }

      if (diam) {
        extraDatasets.push({
          id: 'hf-tommy-ding-diam',
          name: 'Tommy-DING/crypto-illicit-account-detection-multigraphs (DIAM)',
          originalSource: 'HuggingFace Hub / CIKM 2024 DIAM Directed Multigraphs',
          retrievalDate: String(manifest.generatedAt ?? '').slice(0, 10) || '2026-12-17',
          version: String(diam.subset ?? 'EthereumP_graph_dict.npz'),
          recordCount: Number(diam.num_edges ?? 0),
          uniqueAddresses: Number(diam.num_nodes ?? 0),
          phishingCount: Number(diam.illicit_nodes ?? 0),
          legitimateCount: Number(diam.benign_nodes ?? 0),
          unknownCount: Number(diam.unlabeled_nodes ?? 0),
          missingOrDuplicateCount: 0,
          timeRange: 'Multi-edge directed EthereumP / EthereumS transaction networks',
          labelDefinition: 'Node labels y in {-1 (unlabeled), 0 (benign), 1 (illicit)} with 48 node features.',
          processingSteps: [
            'Verified via datasets.load_dataset("Tommy-DING/crypto-illicit-account-detection-multigraphs")',
            'Integrated with graph-engine/construction/graph_loader.py',
          ],
          citation: 'Ding et al., CIKM 2024 Ã¢â‚¬â€ DIAM Multigraphs',
          verifiedSource: true,
        })
      }

      overview.datasets = [...extraDatasets, ...overview.datasets]
    }

    return NextResponse.json(overview, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json(
      { error: 'Unable to read local dataset provenance files.' },
      { status: 500 },
    )
  }
}