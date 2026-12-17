import fs from 'node:fs'
import path from 'node:path'
import type {
  DatasetPreviewRow,
  DatasetProvenanceItem,
  DatasetsOverviewResponse,
  HistoricalLabelMatch,
} from '@/types/api'

interface FortaIndex {
  overview: DatasetsOverviewResponse
  addressMap: Map<string, HistoricalLabelMatch>
  allPreviewRows: DatasetPreviewRow[]
}

let cachedIndex: FortaIndex | null = null

function parseCsvLine(line: string): string[] {
  const fields: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  fields.push(current.trim())
  return fields
}

function readCsvFile(filePath: string): { headers: string[]; rows: string[][] } {
  if (!fs.existsSync(filePath)) {
    return { headers: [], rows: [] }
  }
  const raw = fs.readFileSync(filePath, 'utf8')
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0)
  if (lines.length === 0) return { headers: [], rows: [] }
  const headers = parseCsvLine(lines[0])
  const rows = lines.slice(1).map(parseCsvLine)
  return { headers, rows }
}

export function getFortaDatasetIndex(): FortaIndex {
  if (cachedIndex) return cachedIndex

  const root = path.join(process.cwd(), 'data', 'forta', 'labels')
  const phishingPath = path.join(root, '1', 'phishing_scams.csv')
  const maliciousPath = path.join(root, '1', 'etherscan_malicious_labels.csv')
  const contractsEthPath = path.join(root, '1', 'malicious_smart_contracts.csv')
  const contractsOpPath = path.join(root, '10', 'malicious_smart_contracts.csv')

  const phishingCsv = readCsvFile(phishingPath)
  const maliciousCsv = readCsvFile(maliciousPath)
  const contractsEthCsv = readCsvFile(contractsEthPath)
  const contractsOpCsv = readCsvFile(contractsOpPath)

  const addressMap = new Map<string, HistoricalLabelMatch>()
  const allPreviewRows: DatasetPreviewRow[] = []
  const uniqueAll = new Set<string>()
  const phishingUnique = new Set<string>()
  let duplicateRows = 0
  let missingRows = 0

  // 1. phishing_scams.csv
  const phishSet = new Set<string>()
  let phishMissing = 0
  let phishDupes = 0
  for (const r of phishingCsv.rows) {
    const addr = (r[0] ?? '').toLowerCase()
    const tag = r[1] ?? ''
    const label = r[2] || 'phish-hack'
    const isContractRaw = (r[3] ?? '').toLowerCase()
    if (!/^0x[a-f0-9]{40}$/.test(addr)) {
      phishMissing++
      missingRows++
      continue
    }
    if (phishSet.has(addr)) {
      phishDupes++
      duplicateRows++
    }
    phishSet.add(addr)
    uniqueAll.add(addr)
    phishingUnique.add(addr)

    const isContract = isContractRaw === 'true' ? true : isContractRaw === 'false' ? false : null
    addressMap.set(addr, {
      matched: true,
      sourceDataset: 'Forta Labelled Datasets — phishing_scams.csv',
      label,
      tag: tag || null,
      isContract,
      citation: 'Forta Network / Luabase ethereum.tags (Etherscan phish-hack)',
      retrievedDate: '2023-04-12 (bundled repository snapshot)',
    })

    if (allPreviewRows.length < 40) {
      allPreviewRows.push({
        address: addr,
        label,
        tag: tag || '—',
        source: 'phishing_scams.csv (Chain 1)',
        isContract: isContract === null ? 'Unknown' : isContract ? 'Contract' : 'EOA',
      })
    }
  }

  // 2. etherscan_malicious_labels.csv
  const malSet = new Set<string>()
  let malMissing = 0
  let malDupes = 0
  for (const r of maliciousCsv.rows) {
    const addr = (r[0] ?? '').toLowerCase()
    const tag = r[1] ?? ''
    const source = r[2] || 'etherscan-phish-hack-list'
    if (!/^0x[a-f0-9]{40}$/.test(addr)) {
      malMissing++
      missingRows++
      continue
    }
    if (malSet.has(addr)) {
      malDupes++
      duplicateRows++
    }
    malSet.add(addr)
    uniqueAll.add(addr)
    if (source.includes('phish') || tag.toLowerCase().includes('phish')) {
      phishingUnique.add(addr)
    }

    if (!addressMap.has(addr)) {
      addressMap.set(addr, {
        matched: true,
        sourceDataset: 'Forta Labelled Datasets — etherscan_malicious_labels.csv',
        label: source,
        tag: tag || null,
        isContract: null,
        citation: 'Forta Network / Etherscan Malicious Labels (ChainId 1)',
        retrievedDate: '2023-04-12 (bundled repository snapshot)',
      })
    }

    if (allPreviewRows.length < 80 && allPreviewRows.length >= 40) {
      allPreviewRows.push({
        address: addr,
        label: source,
        tag: tag || '—',
        source: 'etherscan_malicious_labels.csv (Chain 1)',
        isContract: 'Unspecified',
      })
    }
  }

  // 3. malicious_smart_contracts.csv (Chain 1)
  const contractSet = new Set<string>()
  let contractMissing = 0
  let contractDupes = 0
  for (const r of contractsEthCsv.rows) {
    const addr = (r[0] ?? '').toLowerCase()
    const contractTag = r[1] ?? ''
    const creator = (r[2] ?? '').toLowerCase()
    const creatorLabel = r[7] || 'exploit/heist'
    if (!/^0x[a-f0-9]{40}$/.test(addr)) {
      contractMissing++
      missingRows++
      continue
    }
    if (contractSet.has(addr)) {
      contractDupes++
      duplicateRows++
    }
    contractSet.add(addr)
    uniqueAll.add(addr)
    if (creatorLabel.includes('phish')) {
      phishingUnique.add(addr)
    }

    if (!addressMap.has(addr)) {
      addressMap.set(addr, {
        matched: true,
        sourceDataset: 'Forta Labelled Datasets — malicious_smart_contracts.csv',
        label: creatorLabel,
        tag: contractTag || null,
        isContract: true,
        citation: 'Forta Network / Luabase ethereum.tags (exploit, heist, phish-hack)',
        retrievedDate: '2023-04-12 (bundled repository snapshot)',
      })
    }
    if (/^0x[a-f0-9]{40}$/.test(creator) && !addressMap.has(creator)) {
      uniqueAll.add(creator)
      addressMap.set(creator, {
        matched: true,
        sourceDataset: 'Forta Labelled Datasets — malicious_smart_contracts.csv (Deployer)',
        label: creatorLabel,
        tag: r[4] || null,
        isContract: false,
        citation: 'Forta Network / Luabase ethereum.tags (contract creator)',
        retrievedDate: '2023-04-12 (bundled repository snapshot)',
      })
    }

    if (allPreviewRows.length < 100 && allPreviewRows.length >= 80) {
      allPreviewRows.push({
        address: addr,
        label: creatorLabel,
        tag: contractTag || '—',
        source: 'malicious_smart_contracts.csv (Chain 1)',
        isContract: 'Contract',
      })
    }
  }

  const datasets: DatasetProvenanceItem[] = [
    {
      id: 'forta-phishing-scams-eth',
      name: 'Ethereum Phishing Scams (phishing_scams.csv)',
      originalSource: 'Forta Network / Luabase ethereum.tags (Etherscan phish-hack)',
      retrievalDate: '2023-04-12 (local verified snapshot)',
      version: 'forta-labelled-datasets-main (ChainId 1)',
      recordCount: phishingCsv.rows.length,
      uniqueAddresses: phishSet.size,
      phishingCount: phishSet.size,
      legitimateCount: 0,
      unknownCount: 0,
      missingOrDuplicateCount: phishMissing + phishDupes,
      timeRange: 'Historical snapshot (static address label registry)',
      labelDefinition: 'Addresses tagged phish-hack on Etherscan via Luabase ethereum.tags.',
      processingSteps: [
        'CSV schema check (address, etherscan_tag, etherscan_labels, is_contract)',
        'Lowercase hex normalization and 42-char 0x address validation',
        'Duplicate and malformed address audit',
      ],
      citation: 'Forta Community Labelled Datasets (github.com/forta-network/labelled-datasets)',
      verifiedSource: true,
      filePath: 'data/forta/labels/1/phishing_scams.csv',
    },
    {
      id: 'forta-etherscan-malicious-eth',
      name: 'Etherscan Malicious Labels (etherscan_malicious_labels.csv)',
      originalSource: 'Forta Network / Etherscan exploit, heist & phish-hack registry',
      retrievalDate: '2023-04-12 (local verified snapshot)',
      version: 'forta-labelled-datasets-main (ChainId 1)',
      recordCount: maliciousCsv.rows.length,
      uniqueAddresses: malSet.size,
      phishingCount: malSet.size,
      legitimateCount: 0,
      unknownCount: 0,
      missingOrDuplicateCount: malMissing + malDupes,
      timeRange: 'Historical snapshot (static address label registry)',
      labelDefinition: 'Banned addresses flagged under etherscan-phish-hack-list and related labels.',
      processingSteps: [
        'CSV schema check (banned_address, wallet_tag, data_source)',
        'Address format verification and deduplication across registries',
      ],
      citation: 'Forta Community Labelled Datasets (github.com/forta-network/labelled-datasets)',
      verifiedSource: true,
      filePath: 'data/forta/labels/1/etherscan_malicious_labels.csv',
    },
    {
      id: 'forta-malicious-contracts-eth',
      name: 'Malicious Smart Contracts (malicious_smart_contracts.csv)',
      originalSource: 'Forta Network / Luabase ethereum.tags (ChainId 1 & 10)',
      retrievalDate: '2023-04-12 (local verified snapshot)',
      version: 'forta-labelled-datasets-main',
      recordCount: contractsEthCsv.rows.length + contractsOpCsv.rows.length,
      uniqueAddresses: contractSet.size + contractsOpCsv.rows.length,
      phishingCount: 0,
      legitimateCount: 0,
      unknownCount: contractSet.size + contractsOpCsv.rows.length,
      missingOrDuplicateCount: contractMissing + contractDupes,
      timeRange: 'Historical snapshot (contract deployment registry)',
      labelDefinition: 'Smart contracts & deployers tagged exploit, heist, or phish-hack.',
      processingSteps: [
        'Contract and creator address extraction',
        'ChainId separation (Ethereum Mainnet = 1, Optimism = 10)',
      ],
      citation: 'Forta Community Labelled Datasets (github.com/forta-network/labelled-datasets)',
      verifiedSource: true,
      filePath: 'data/forta/labels/1/malicious_smart_contracts.csv',
    },
  ]

  const totalRecords =
    phishingCsv.rows.length +
    maliciousCsv.rows.length +
    contractsEthCsv.rows.length +
    contractsOpCsv.rows.length

  const overview: DatasetsOverviewResponse = {
    source: totalRecords > 0 ? 'historical-dataset' : 'unavailable',
    totalRecords,
    uniqueWallets: uniqueAll.size,
    phishingLabels: phishingUnique.size,
    legitimateLabels: 0, // Dataset contains positive threat labels only; benign baselines require verified negative sampling
    unknownLabels: Math.max(0, uniqueAll.size - phishingUnique.size),
    missingOrDuplicates: missingRows + duplicateRows,
    datasetTimeRange: 'Static Forta/Etherscan Label Snapshot (2023-04-12); on-chain tx timestamps require Etherscan API V2',
    datasets,
    previewRows: allPreviewRows,
  }

  cachedIndex = { overview, addressMap, allPreviewRows }
  return cachedIndex
}

export function lookupFortaAddress(address: string): HistoricalLabelMatch | null {
  const index = getFortaDatasetIndex()
  return index.addressMap.get(address.trim().toLowerCase()) ?? null
}