"""Community detection and connected component helpers."""

from __future__ import annotations
import networkx as nx


def detect_communities(graph: nx.DiGraph) -> list[list[str]]:
    if graph.number_of_nodes() == 0:
        return []
    undirected = graph.to_undirected()
    comms = nx.community.greedy_modularity_communities(undirected)
    return [[str(n) for n in c] for c in comms]