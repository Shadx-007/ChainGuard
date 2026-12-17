"""Live Ethereum Mainnet JSON-RPC, Blockscout Explorer, Etherscan V2, and Supabase health checks."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
import httpx
from services.api.app.config import settings


def check_ethereum_rpc_block() -> int | None:
    try:
        res = httpx.post(
            settings.ETHEREUM_RPC_URL,
            json={"jsonrpc": "2.0", "method": "eth_blockNumber", "params": [], "id": 1},
            timeout=3.5,
        )
        if res.status_code == 200:
            hex_block = res.json().get("result")
            if isinstance(hex_block, str) and hex_block.startswith("0x"):
                return int(hex_block, 16)
    except Exception:
        pass
    return None


def check_supabase_connected() -> bool:
    if not settings.SUPABASE_URL or not settings.SUPABASE_KEY:
        return False
    try:
        res = httpx.get(
            f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1/settings",
            headers={"apikey": settings.SUPABASE_KEY},
            timeout=3.5,
        )
        return res.status_code == 200
    except Exception:
        return False


def _map_blockscout_tx(item: dict[str, Any], target_addr: str | None = None) -> dict[str, Any]:
    frm = str((item.get("from") or {}).get("hash") or "").lower()
    to_obj = item.get("to") or {}
    to = str(to_obj.get("hash") or "").lower()
    val_wei = float(item.get("value") or 0)
    ts_raw = str(item.get("timestamp") or "")
    ts_clean = ts_raw.replace("T", " ").replace(".000000Z", "").replace("Z", "")[:19]
    gas_used = int(item.get("gas_used") or 21000)
    status_raw = str(item.get("status") or item.get("result") or "ok").lower()
    status = "success" if status_raw in ("ok", "success", "1", "true") else "failed"

    direction = None
    if target_addr:
        t = target_addr.lower()
        if frm == t and to != t:
            direction = "out"
        elif to == t:
            direction = "in"

    return {
        "hash": str(item.get("hash") or ""),
        "from": frm,
        "to": to or "0x0000000000000000000000000000000000000000",
        "valueEth": round(val_wei / 1e18, 6),
        "timestamp": ts_clean or datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S"),
        "blockNumber": int(item.get("block_number") or 0),
        "gasUsed": gas_used,
        "status": status,
        "direction": direction,
    }


def fetch_live_transactions(address: str | None = None, limit: int = 50) -> list[dict[str, Any]]:
    base = settings.BLOCKSCOUT_API_URL.rstrip("/")
    url = (
        f"{base}/addresses/{address.strip()}/transactions"
        if address
        else f"{base}/transactions?filter=validated"
    )
    try:
        res = httpx.get(url, timeout=6.0)
        if res.status_code != 200:
            return []
        items = res.json().get("items") or []
        mapped = [_map_blockscout_tx(it, address) for it in items[:limit]]
        return [m for m in mapped if m["hash"]]
    except Exception:
        return []