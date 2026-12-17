export type DataProvenanceSource =
  | 'live-backend'
  | 'historical-dataset'
  | 'illustrative-demo'
  | 'unavailable'

export type RiskOutcome =
  | 'phishing-associated'
  | 'no-known-association'
  | 'insufficient-data'

export type NodeLabelType =
  | 'ordinary'
  | 'phishing'
  | 'unknown'
  | 'legitimate'

export interface ApiErrorPayload {
  error: string
  code?:
    | 'API_UNAVAILABLE'
    | 'TIMEOUT'
    | 'INVALID_ADDRESS'
    | 'MISSING_HISTORY'
    | 'RATE_LIMITED'
    | 'INSUFFICIENT_DATASET'
    | 'MODEL_UNAVAILABLE'
    | 'SERVER_ERROR'
  status: number
  detail?: string
}

export interface HealthResponse {
  status: 'online' | 'degraded' | 'offline'
  service: string
  version: string
  backendConnected: boolean
  databaseConnected: boolean
  ethereumProviderConnected: boolean
  mlModelLoaded: boolean
  loadedModels: string[]
  historicalDatasetAvailable: boolean
  checkedAt: string
  message?: string
}

export interface NetworkStatusResponse {
  network: string
  chainId: number
  latestBlock: number | null
  providerStatus: 'connected' | 'not-configured' | 'error'
  lastSyncedAt: string | null
}

export interface WalletFeatureContribution {
  key: string
  label: string
  family: 'structural' | 'transaction' | 'temporal' | 'neighbourhood'
  value: number | null
  formattedValue: string
  normalizedImpact: number // 0 to 100 for bar visualization
  direction: 'risk-increasing' | 'risk-mitigating' | 'neutral'
  description: string
}

export interface WalletActivityPoint {
  date: string
  incomingCount: number
  outgoingCount: number
  incomingEth: number
  outgoingEth: number
}

export interface LargestTransferItem {
  txHash: string
  direction: 'in' | 'out'
  counterparty: string
  valueEth: number
  timestamp: string
}

export interface HistoricalLabelMatch {
  matched: boolean
  sourceDataset: string
  label: string
  tag: string | null
  isContract: boolean | null
  citation: string
  retrievedDate: string
}

export interface WalletAnalysisResponse {
  address: string
  network: string
  source: DataProvenanceSource
  outcome: RiskOutcome
  riskCategory: 'High Risk Signal' | 'Elevated Signal' | 'Low Observed Signal' | 'Inconclusive'
  predictedProbability: number | null
  decisionThreshold: number | null
  modelVersion: string
  analysisTimestamp: string
  dataCoverage: string
  summary: {
    firstObserved: string | null
    lastObserved: string | null
    totalTransactions: number | null
    incomingTransactions: number | null
    outgoingTransactions: number | null
    uniqueSenders: number | null
    uniqueReceivers: number | null
    totalIncomingEth: number | null
    totalOutgoingEth: number | null
    avgTransferDelayHours: number | null
    transactionFrequencyPerDay: number | null
  }
  historicalLabel: HistoricalLabelMatch | null
  features: WalletFeatureContribution[]
  explanations: string[]
  caveat: string
  activitySeries: WalletActivityPoint[]
  largestTransfers: LargestTransferItem[]
}

export interface GraphNodeData {
  id: string
  address: string
  label: string
  category: NodeLabelType
  riskProbability: number | null
  incomingDegree: number
  outgoingDegree: number
  transactionCount: number
  totalEth: number
  connectedWalletCount: number
  lastObserved: string | null
  verifiedLabel?: string | null
}

export interface GraphEdgeData {
  id: string
  source: string
  target: string
  transactionCount: number
  totalEth: number
  txHashes: string[]
  firstObserved: string
  latestObserved: string
}

export interface WalletGraphResponse {
  rootAddress: string | null
  source: DataProvenanceSource
  nodes: GraphNodeData[]
  edges: GraphEdgeData[]
  note: string
}

export interface TransactionRecord {
  hash: string
  from: string
  to: string
  valueEth: number
  timestamp: string
  blockNumber: number
  gasUsed: number
  status: 'success' | 'failed' | 'pending'
  direction?: 'in' | 'out' | 'internal'
  counterpartyLabel?: NodeLabelType
}

export interface TransactionsResponse {
  source: DataProvenanceSource
  total: number
  page: number
  pageSize: number
  records: TransactionRecord[]
}

export type ModelKey = 'random_forest' | 'xgboost' | 'gcn'

export interface ModelEvaluationMetric {
  modelKey: ModelKey
  modelName: string
  available: boolean
  statusLabel: string
  accuracy: number | null
  precision: number | null
  recall: number | null
  f1Score: number | null
  rocAuc: number | null
  prAuc: number | null
  trainingTimeSec: number | null
  inferenceTimeMs: number | null
  confusionMatrix: {
    tp: number
    tn: number
    fp: number
    fn: number
  } | null
  rocCurve: { fpr: number; tpr: number }[]
  prCurve: { recall: number; precision: number }[]
  featureImportance: { feature: string; importance: number; family: string }[]
  ablation: {
    variant: string
    f1Score: number | null
    rocAuc: number | null
    prAuc: number | null
  }[]
  temporalEvaluation: {
    splitStrategy: 'Time-based split' | 'Random split' | 'Not configured'
    trainingPeriod: string
    validationPeriod: string
    testingPeriod: string
    datasetCoverage: string
  }
}

export interface ModelsEvaluationResponse {
  source: DataProvenanceSource
  available: boolean
  models: ModelEvaluationMetric[]
  note: string
}

export interface DatasetProvenanceItem {
  id: string
  name: string
  originalSource: string
  retrievalDate: string
  version: string
  recordCount: number
  uniqueAddresses: number
  phishingCount: number
  legitimateCount: number
  unknownCount: number
  missingOrDuplicateCount: number
  timeRange: string
  labelDefinition: string
  processingSteps: string[]
  citation: string
  verifiedSource: boolean
  filePath?: string
}

export interface DatasetPreviewRow {
  address: string
  label: string
  tag: string
  source: string
  isContract: string
}

export interface DatasetsOverviewResponse {
  source: DataProvenanceSource
  totalRecords: number
  uniqueWallets: number
  phishingLabels: number
  legitimateLabels: number
  unknownLabels: number
  missingOrDuplicates: number
  datasetTimeRange: string
  datasets: DatasetProvenanceItem[]
  previewRows: DatasetPreviewRow[]
}

export interface UserProfile {
  id: string
  email: string
  name: string
  institution: string
  department: string
  role: 'researcher' | 'admin'
  authMode: 'supabase' | 'local-demo-session'
  createdAt: string
}

export interface SavedInvestigation {
  id: string
  walletAddress: string
  title: string
  investigationDate: string
  analysisVersion: string
  prediction: RiskOutcome
  probability: number | null
  source: DataProvenanceSource
  notes: string
  savedGraph?: WalletGraphResponse | null
  ownerEmail: string
}

export interface SavedNetworkInvestigation {
  id: string
  title: string
  rootAddress: string
  createdAt: string
  nodeCount: number
  edgeCount: number
  notes: string
  graph: WalletGraphResponse
  ownerEmail: string
}

export interface ExperimentRecord {
  id: string
  name: string
  modelKey: ModelKey
  featureSet: 'Transaction only' | 'Graph only' | 'Transaction + Graph' | 'Transaction + Graph + Temporal'
  splitStrategy: 'Time-based split' | 'Random split'
  datasetVersion: string
  hyperparameters: string
  status: 'completed' | 'queued' | 'schema-draft'
  f1Score: number | null
  rocAuc: number | null
  createdAt: string
  ownerEmail: string
}

export interface GeneratedReport {
  id: string
  title: string
  reportType: 'wallet-risk' | 'network-analysis' | 'model-evaluation' | 'dataset-audit'
  subject: string
  createdAt: string
  source: DataProvenanceSource
  modelVersion: string
  format: 'JSON' | 'Markdown' | 'CSV'
  payload: unknown
  ownerEmail: string
}

export interface AuditLogEntry {
  id: string
  timestamp: string
  actor: string
  action: string
  resource: string
  outcome: 'success' | 'blocked'
}