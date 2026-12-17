"""Graph construction utilities for Ethereum transaction networks."""

from __future__ import annotations

from typing import Any
import networkx as nx
import pandas as pd


def build_directed_transaction_graph(edges_df: pd.DataFrame) -> nx.DiGraph:
    """Build a directed weighted NetworkX graph from an edge dataframe."""
    g = nx.DiGraph()
    if edges_df.empty:
        return g

    src_col = "src" if "src" in edges_df.columns else ("from_address" if "from_address" in edges_df.columns else "src_id")
    dst_col = "dst" if "dst" in edges_df.columns else ("to_address" if "to_address" in edges_df.columns else "dst_id")
    val_col = "value_eth" if "value_eth" in edges_df.columns else ("value_wei" if "value_wei" in edges_df.columns else None)
    ts_col = "ts" if "ts" in edges_df.columns else ("timestamp" if "timestamp" in edges_df.columns else None)

    for _, row in edges_df.iterrows():
        src = str(row[src_col]).strip().lower()
        dst = str(row[dst_col]).strip().lower()
        if not src or not dst:
            continue
        raw_val = row[val_col] if val_col else 0.0
        try:
            val = float(raw_val)
            if val_col == "value_wei":
                val = val / 1e18
        except (TypeError, ValueError):
            val = 0.0
        ts = row[ts_col] if ts_col else 0

        if g.has_edge(src, dst):
            edge = g[src][dst]
            edge["tx_count"] += 1
            edge["total_eth"] += val
            edge["latest_ts"] = max(str(edge["latest_ts"]), str(ts))
        else:
            g.add_edge(src, dst, tx_count=1, total_eth=val, first_ts=str(ts), latest_ts=str(ts))
    return g