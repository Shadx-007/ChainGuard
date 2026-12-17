from __future__ import annotations
import networkx as nx

def average_graph_clustering(graph: nx.DiGraph) -> float:
    if graph.number_of_nodes() == 0:
        return 0.0
    return float(nx.average_clustering(graph.to_undirected()))