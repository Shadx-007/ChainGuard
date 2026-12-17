from __future__ import annotations
import networkx as nx

def shortest_risk_path(graph: nx.DiGraph, source: str, target: str) -> list[str]:
    if source not in graph or target not in graph:
        return []
    try:
        return [str(n) for n in nx.shortest_path(graph, source=source, target=target)]
    except nx.NetworkXNoPath:
        return []