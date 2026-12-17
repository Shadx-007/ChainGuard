from __future__ import annotations
import os
from pathlib import Path

_THIS_FILE = Path(__file__).resolve()
SERVICE_DIR = _THIS_FILE.parents[2]
ASSETS_DIR = SERVICE_DIR / "assets"
_CANDIDATES = [_THIS_FILE.parents[i] for i in range(min(5, len(_THIS_FILE.parents)))]
ROOT_DIR = next((p for p in _CANDIDATES if (p / "ml").exists() or (p / "data").exists()), SERVICE_DIR)

_env_local = ROOT_DIR / ".env.local"
if _env_local.exists():
    for _line in _env_local.read_text(encoding="utf-8").splitlines():
        _line = _line.strip()
        if not _line or _line.startswith("#") or "=" not in _line:
            continue
        _k, _v = _line.split("=", 1)
        os.environ.setdefault(_k.strip(), _v.strip())

REGISTRY_DIR = Path(os.getenv("CHAINGUARD_REGISTRY_DIR", ROOT_DIR / "ml" / "models" / "registry"))
DATA_DIR = Path(os.getenv("CHAINGUARD_DATA_DIR", ROOT_DIR / "data"))
FRAUD_CSV_PATH = Path(
    os.getenv(
        "CHAINGUARD_FRAUD_CSV",
        ROOT_DIR / "ml" / "Ethereum-Fraud-Detection-main" / "Data" / "address_data_combined.csv",
    )
)
FORTA_DIR = Path(os.getenv("FORTA_DATA_DIR", DATA_DIR / "raw" / "forta" / "labels"))
FESEVU_DIR = Path(os.getenv("FESEVU_DATA_DIR", DATA_DIR / "raw" / "external" / "fesevu"))
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
ETHERSCAN_API_KEY = os.getenv("ETHERSCAN_API_KEY", "")
ETHEREUM_RPC_URL = os.getenv("ETHEREUM_RPC_URL", "https://ethereum-rpc.publicnode.com")
BLOCKSCOUT_API_URL = os.getenv("BLOCKSCOUT_API_URL", "https://eth.blockscout.com/api/v2")
FASTAPI_BEARER_TOKEN = os.getenv("FASTAPI_BEARER_TOKEN", "")
SUPABASE_URL = os.getenv("NEXT_PUBLIC_SUPABASE_URL", "").strip()
SUPABASE_KEY = (
    os.getenv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "").strip()
    or os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "").strip()
)