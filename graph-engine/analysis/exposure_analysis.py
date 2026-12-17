"""Wallet relationship, exposure, and cluster analysis helpers."""

from __future__ import annotations
import networkx as nx


def compute_risky_neighbour_exposure(
    graph: nx.DiGraph, address: str, risky_set: set[str]
) -> dict[str, float]:
    addr = address.lower()
    if addr not in graph:
        return {"one_hop_ratio": 0.0, "risky_neighbours": 0.0, "total_neighbours": 0.0}
    neighbors = set(graph.predecessors(addr)) | set(graph.successors(addr))
    risky = sum(1 for n in neighbors if str(n).lower() in risky_set)
    return {
        "one_hop_ratio": float(risky / max(len(neighbors), 1)),
        "risky_neighbours": float(risky),
        "total_neighbours": float(len(neighbors)),
    }