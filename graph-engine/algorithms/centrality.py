"""Centrality algorithms for Ethereum wallet graphs."""

from __future__ import annotations
import networkx as nx


def compute_node_centralities(graph: nx.DiGraph, target_node: str | None = None) -> dict[str, dict[str, float]]:
    if graph.number_of_nodes() == 0:
        return {}
    pr = nx.pagerank(graph, weight="total_eth")
    clustering = nx.clustering(graph.to_undirected())
    btw = (
        nx.betweenness_centrality(graph, k=min(100, graph.number_of_nodes()), normalized=True)
        if graph.number_of_nodes() > 2
        else {n: 0.0 for n in graph.nodes()}
    )

    nodes = [target_node] if target_node and target_node in graph else list(graph.nodes())
    return {
        str(n): {
            "in_degree": float(graph.in_degree(n)),
            "out_degree": float(graph.out_degree(n)),
            "pagerank": float(pr.get(n, 0.0)),
            "betweenness": float(btw.get(n, 0.0)),
            "clustering": float(clustering.get(n, 0.0)),
        }
        for n in nodes
    }