"""Unit tests for ChainGuard graph-engine construction, centrality, and exposure."""

from __future__ import annotations

import importlib.util
import sys
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
GE_DIR = ROOT / "graph-engine"


def _load(rel: str):
    spec = importlib.util.spec_from_file_location(rel.replace("/", "_"), GE_DIR / rel)
    mod = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(mod)
    return mod


def test_graph_construction_and_algorithms() -> None:
    build_mod = _load("construction/build_graph.py")
    cent_mod = _load("algorithms/centrality.py")
    comm_mod = _load("algorithms/community_detection.py")
    cc_mod = _load("algorithms/connected_components.py")
    exp_mod = _load("analysis/exposure_analysis.py")

    df = pd.DataFrame(
        [
            {"from_address": "0xaaa", "to_address": "0xbad", "value_eth": 1.5, "timestamp": 100},
            {"from_address": "0xbbb", "to_address": "0xbad", "value_eth": 2.5, "timestamp": 200},
            {"from_address": "0xbad", "to_address": "0xccc", "value_eth": 3.9, "timestamp": 300},
        ]
    )

    g = build_mod.build_directed_transaction_graph(df)
    assert g.number_of_nodes() == 4
    assert g.number_of_edges() == 3

    centralities = cent_mod.compute_node_centralities(g, target_node="0xbad")
    assert centralities["0xbad"]["in_degree"] == 2.0
    assert centralities["0xbad"]["out_degree"] == 1.0
    assert centralities["0xbad"]["pagerank"] > 0.0

    comms = comm_mod.detect_communities(g)
    assert len(comms) >= 1

    comp = cc_mod.summarize_components(g)
    assert comp["weakly_connected"] == 1
    assert comp["largest_wcc"] == 4

    exp = exp_mod.compute_risky_neighbour_exposure(g, "0xaaa", {"0xbad"})
    assert exp["one_hop_ratio"] == 1.0