"""Load ego-networks and DIAM/fesevu graph slices into NetworkX."""

from __future__ import annotations

from pathlib import Path
from typing import Any
import networkx as nx
import numpy as np


def load_diam_subgraph(npz_path: str | Path, max_edges: int = 50000) -> nx.DiGraph:
    z = np.load(npz_path, allow_pickle=True)
    edge_index = z["edge_index"][:, :max_edges]
    edge_attr = z["edge_attr"][:max_edges]
    y = z["y"]

    g = nx.DiGraph()
    for idx in range(edge_index.shape[1]):
        u = int(edge_index[0, idx])
        v = int(edge_index[1, idx])
        amt = float(edge_attr[idx, 0]) if edge_attr.shape[1] > 0 else 0.0
        ts = float(edge_attr[idx, 1]) if edge_attr.shape[1] > 1 else 0.0
        if u not in g:
            g.add_node(u, label=int(y[u]))
        if v not in g:
            g.add_node(v, label=int(y[v]))
        if g.has_edge(u, v):
            g[u][v]["tx_count"] += 1
            g[u][v]["total_eth"] += amt
        else:
            g.add_edge(u, v, tx_count=1, total_eth=amt, latest_ts=ts)
    return g