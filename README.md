# ChainGuard

**Ethereum Phishing Account Detection Using Transaction Graph Features and Machine Learning**

*Intelligence-driven Ethereum wallet risk analysis.*

Developed for the **Department of Computer Science and Engineering (CSE)**, **Dayananda Sagar College of Engineering (DSCE)** — Academic Year **2026–2027**.  
Aligned with **UN SDG 16 (Target 16.4)** and **UN SDG 9 (Industry, Innovation & Infrastructure)**.

---

## Key Capabilities

- **Public Wallet Risk Assessment (`/investigate`)**: Ethereum `0x` address validation, real-time XGBoost probability scoring, Forta/fesevu historical label registry lookups, live Mainnet transfer inspection, feature attribution bars/charts, and `WHY WAS THIS WALLET FLAGGED?` explainability.
- **Interactive Transaction Network Explorer (`/network`)**: Cytoscape.js directed graph visualization with Force-directed (`cose`), Hierarchical (`breadthfirst`), and Circular (`circle`) layouts, node/edge inspectors, incoming/outgoing path highlighting, ETH & date filters, and PNG/SVG/JSON export.
- **Transaction Intelligence (`/transactions`)**: Searchable, sortable TanStack Table ledger backed by live Ethereum Mainnet Explorer (Blockscout / JSON-RPC) and the `fesevu/ethereum_fraud_dataset_by_activity` corpus, with CSV export and volume/cadence charts.
- **ML Model Evaluation Lab (`/models`)**: Reproducible benchmark comparisons across **Random Forest**, **XGBoost**, and **PyTorch Graph Convolutional Network (GCN)** with confusion matrices, ROC & Precision-Recall curves, feature importance, 4-stage ablation study, and temporal split controls.
- **Datasets & Provenance (`/datasets`)**: Verified dataset statistics, processing lineage, and authenticated CSV/Parquet schema & duplicate validation.
- **Methodology & Project Brief (`/methodology`, `/project`)**: End-to-end 7-stage research protocol, verifiable citations, system architecture, limitations, and DSCE academic metadata.
- **Authenticated Workspace & RBAC (`/login`, `/workspace/*`)**: Supabase Auth (`signIn`, `register`, `forgot-password`), saved wallet investigations, private graph snapshots, ML experiments, downloadable JSON/Markdown reports, service health settings, and admin audit controls.

---

## Benchmark Results (`ml/models/registry/evaluation_report.json`)

Evaluated on a stratified 70/10/20 split of `address_data_combined.csv` (`14,155` Ethereum accounts: `6,518` fraud/phishing, `7,637` normal):

| Model | Accuracy | Precision | Recall | F1-Score | ROC-AUC | PR-AUC |
|-------|----------|-----------|--------|----------|---------|--------|
| **Random Forest** | 0.9354 | 0.9295 | 0.9302 | 0.9299 | 0.9846 | 0.9827 |
| **XGBoost** | **0.9452** | **0.9416** | **0.9394** | **0.9405** | **0.9890** | **0.9878** |
| **PyTorch GCN** *(2,400 k-NN nodes)* | 0.8712 | 0.8564 | 0.8723 | 0.8643 | 0.9452 | 0.9464 |

---

## Connected Datasets

1. **HuggingFace `fesevu/ethereum_fraud_dataset_by_activity`** (`114,739` labeled accounts in `targets_global.parquet`, `31,979` edges in `2015-08` slice, streamed daily transactions via `datasets.load_dataset`).
2. **HuggingFace `Tommy-DING/crypto-illicit-account-detection-multigraphs` (DIAM)** (`EthereumP` & `EthereumS` directed multigraphs via `datasets.load_dataset` + `graph_loader.py`).
3. **Forta Labelled Datasets** (`data/raw/forta/labels/` — `15,260` Etherscan `phish-hack`, `exploit`, and `heist` address records).
4. **Ethereum Fraud Detection Combined** (`ml/Ethereum-Fraud-Detection-main/Data/address_data_combined.csv` — `14,155` labeled accounts).

---

## Repository Structure

```text
chainguard/
├── app/ & components/ & lib/     # Active Next.js 16 App Router application
├── apps/web/                     # Monorepo web package mirror
├── services/api/                 # Python FastAPI backend (routers, ML service, Ethereum RPC/Blockscout)
├── ml/
│   ├── data/ingestion/           # HuggingFace (fesevu, Tommy-DING) & local dataset loaders
│   ├── features/                 # Transaction, structural graph, temporal & neighbourhood features
│   ├── models/                   # Random Forest, XGBoost, Logistic Regression & PyTorch GCN
│   ├── evaluation/               # ROC-AUC, PR-AUC, confusion matrix & ablation metrics
│   └── scripts/train_all.py      # End-to-end ingestion, training & artifact export
├── graph-engine/                 # NetworkX graph construction, centrality, communities & exposure
├── data/                         # Forta labels, metadata manifests & external dataset caches
├── packages/contracts/           # OpenAPI 3.1 contract
├── database/                     # PostgreSQL / Supabase schema & RLS policies
├── infrastructure/scripts/       # Maintenance & junk cleanup utilities
├── reports/                      # Evaluation summaries & walkthrough media
├── tests/                        # Integration tests & standalone test runner
├── docker-compose.yml            # Multi-service container orchestration
└── .github/workflows/            # Web & Backend/ML CI pipelines
```

---

## Quick Start

### 1. Environment Variables
Copy `.env.example` to `.env.local` and configure your keys:
```env
NEXT_PUBLIC_API_BASE_URL=
FASTAPI_BASE_URL=http://127.0.0.1:8000
FASTAPI_BEARER_TOKEN=your-shared-secret

NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

### 2. Install Dependencies
```bash
# Frontend
npm install

# Python ML & FastAPI Backend
pip install -r services/api/requirements.txt
```

### 3. Ingest HuggingFace Datasets & Train ML Models
```bash
python ml/scripts/train_all.py
```

### 4. Run Backend & Frontend
```bash
# Terminal 1 — FastAPI Backend
python -m uvicorn services.api.app.main:app --host 127.0.0.1 --port 8000

# Terminal 2 — Next.js Frontend
npm run dev
```
Open **http://localhost:3000** (FastAPI docs at **http://127.0.0.1:8000/docs**).

---

## Running Tests & Verification

```bash
# Full ML + FastAPI + Live Next.js + Supabase test suite
python tests/run_all_tests.py

# Frontend TypeScript & production build check
npx tsc --noEmit
npm run build
```

---

## License

MIT License — see [LICENSE](LICENSE).