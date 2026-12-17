import type {
  ApiErrorPayload,
  DatasetsOverviewResponse,
  HealthResponse,
  ModelsEvaluationResponse,
  NetworkStatusResponse,
  TransactionsResponse,
  WalletAnalysisResponse,
  WalletGraphResponse,
} from '@/types/api'

export class ApiClientError extends Error {
  status: number
  code: NonNullable<ApiErrorPayload['code']>
  detail?: string

  constructor(
    message: string,
    status = 500,
    code: NonNullable<ApiErrorPayload['code']> = 'SERVER_ERROR',
    detail?: string,
  ) {
    super(message)
    this.name = 'ApiClientError'
    this.status = status
    this.code = code
    this.detail = detail
  }
}

const ETH_ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/

export function isValidEthereumAddress(address: string): boolean {
  return ETH_ADDRESS_RE.test(address.trim())
}

export function formatShortAddress(value: string, head = 8, tail = 6): string {
  if (!value || value.length <= head + tail + 2) return value
  return `${value.slice(0, head)}ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦${value.slice(-tail)}`
}

function getBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.trim()
  if (configured) return configured.replace(/\/+$/, '')
  return ''
}

async function requestJson<T>(
  path: string,
  init?: RequestInit & { timeoutMs?: number },
): Promise<T> {
  const base = getBaseUrl()
  const url = `${base}${path}`
  const timeoutMs = init?.timeoutMs ?? 12000

  try {
    const response = await fetch(url, {
      ...init,
      headers: {
        accept: 'application/json',
        ...(init?.headers ?? {}),
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    })

    if (!response.ok) {
      let body: Partial<ApiErrorPayload> = {}
      try {
        body = (await response.json()) as Partial<ApiErrorPayload>
      } catch {
        // Ignore non-JSON error bodies
      }

      if (response.status === 400) {
        throw new ApiClientError(
          body.error ?? 'Invalid request parameters.',
          400,
          body.code ?? 'INVALID_ADDRESS',
          body.detail,
        )
      }
      if (response.status === 404) {
        throw new ApiClientError(
          body.error ?? 'Requested resource or transaction history was not found.',
          404,
          body.code ?? 'MISSING_HISTORY',
          body.detail,
        )
      }
      if (response.status === 429) {
        throw new ApiClientError(
          body.error ?? 'Rate limit exceeded. Wait briefly before retrying.',
          429,
          'RATE_LIMITED',
          body.detail,
        )
      }
      if (response.status === 503) {
        throw new ApiClientError(
          body.error ?? 'Backend service or ML model is currently unavailable.',
          503,
          body.code ?? 'MODEL_UNAVAILABLE',
          body.detail,
        )
      }
      throw new ApiClientError(
        body.error ?? `API returned HTTP ${response.status}.`,
        response.status,
        body.code ?? 'SERVER_ERROR',
        body.detail,
      )
    }

    return (await response.json()) as T
  } catch (err) {
    if (err instanceof ApiClientError) throw err
    if (err instanceof DOMException && err.name === 'TimeoutError') {
      throw new ApiClientError(
        'Request timed out while waiting for the analysis service.',
        504,
        'TIMEOUT',
      )
    }
    throw new ApiClientError(
      'Unable to reach the ChainGuard API service.',
      502,
      'API_UNAVAILABLE',
      err instanceof Error ? err.message : undefined,
    )
  }
}

export const apiClient = {
  getHealth: () => requestJson<HealthResponse>('/api/v1/health', { timeoutMs: 5000 }),

  getNetworkStatus: async (): Promise<NetworkStatusResponse> => {
    const base = getBaseUrl()
    if (!base) {
      return {
        network: 'Ethereum Mainnet',
        chainId: 1,
        latestBlock: null,
        providerStatus: 'not-configured',
        lastSyncedAt: null,
      }
    }
    return requestJson<NetworkStatusResponse>('/api/v1/network/status', { timeoutMs: 5000 })
  },

  analyzeWallet: (address: string) => {
    if (!isValidEthereumAddress(address)) {
      return Promise.reject(
        new ApiClientError(
          'Enter a valid 42-character Ethereum address beginning with 0x.',
          400,
          'INVALID_ADDRESS',
        ),
      )
    }
    return requestJson<WalletAnalysisResponse>('/api/v1/wallet/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ address: address.trim() }),
      timeoutMs: 18000,
    })
  },

  getWalletGraph: async (address: string): Promise<WalletGraphResponse | null> => {
    const res = await requestJson<WalletGraphResponse>(`/api/v1/wallet/${address.trim()}/graph`)
    return res.nodes.length > 0 ? res : null
  },

  getTransactions: async (address?: string, mode = 'auto'): Promise<TransactionsResponse | null> => {
    const path = address
      ? `/api/v1/wallet/${address.trim()}/transactions?mode=${encodeURIComponent(mode)}`
      : `/api/v1/transactions?mode=${encodeURIComponent(mode)}`
    const res = await requestJson<TransactionsResponse>(path)
    return res.records.length > 0 ? res : null
  },

  getModelsEvaluation: () =>
    requestJson<ModelsEvaluationResponse>('/api/v1/models', { timeoutMs: 6000 }),

  getDatasetsOverview: () =>
    requestJson<DatasetsOverviewResponse>('/api/v1/datasets', { timeoutMs: 8000 }),

  uploadDatasetPreview: async (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    const response = await fetch(`${getBaseUrl()}/api/v1/datasets/upload`, {
      method: 'POST',
      body: formData,
    })
    const data = await response.json()
    if (!response.ok) {
      throw new ApiClientError(data.error ?? 'Upload inspection failed.', response.status)
    }
    return data as {
      fileName: string
      sizeBytes: number
      format: 'csv' | 'parquet'
      schemaValid: boolean
      headers: string[]
      rowCount: number | null
      sampledRows?: number
      missingValues: number | null
      duplicateCount: number | null
      preview?: string[][]
      note: string
    }
  },
}
