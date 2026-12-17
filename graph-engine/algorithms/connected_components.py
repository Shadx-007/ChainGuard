from __future__ import annotations
import networkx as nx

def summarize_components(graph: nx.DiGraph) -> dict[str, int]:
    if graph.number_of_nodes() == 0:
        return {"weakly_connected": 0, "strongly_connected": 0, "largest_wcc": 0}
    wccs = list(nx.weakly_connected_components(graph))
    sccs = list(nx.strongly_connected_components(graph))
    return {
        "weakly_connected": len(wccs),
        "strongly_connected": len(sccs),
        "largest_wcc": max((len(c) for c in wccs), default=0),
    }