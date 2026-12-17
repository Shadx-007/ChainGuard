"""HuggingFace dataset loaders for ChainGuard.

Integrates:
1. Tommy-DING/crypto-illicit-account-detection-multigraphs (DIAM EthereumP / EthereumS)
2. fesevu/ethereum_fraud_dataset_by_activity (GNN edges & labels + activity datasets)
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from datasets import load_dataset
from huggingface_hub import hf_hub_download


def load_fesevu_activity_dataset(
    cache_dir: str | Path = "data/raw/external/fesevu",
    max_stream_rows: int = 1000,
) -> dict[str, Any]:
    """Load fesevu/ethereum_fraud_dataset_by_activity using HuggingFace datasets + Hub."""
    cache_path = Path(cache_dir)
    cache_path.mkdir(parents=True, exist_ok=True)

    # 1. Stream daily activity rows via datasets.load_dataset
    ds_stream = load_dataset(
        "fesevu/ethereum_fraud_dataset_by_activity",
        split="train",
        streaming=True,
    )
    streamed_rows: list[dict[str, Any]] = []
    for idx, row in enumerate(ds_stream):
        streamed_rows.append(dict(row))
        if idx + 1 >= max_stream_rows:
            break
    tx_sample_df = pd.DataFrame(streamed_rows)

    # 2. Fetch compact GNN labels & monthly edge slice directly via hf_hub_download
    targets_local = hf_hub_download(
        repo_id="fesevu/ethereum_fraud_dataset_by_activity",
        filename="gnn_dataset/labels/targets_global.parquet",
        repo_type="dataset",
    )
    edges_local = hf_hub_download(
        repo_id="fesevu/ethereum_fraud_dataset_by_activity",
        filename="gnn_dataset/edges_by_month/month=2015-08/edges.parquet",
        repo_type="dataset",
    )
    targets_df = pd.read_parquet(targets_local)
    edges_df = pd.read_parquet(edges_local)

    targets_out = cache_path / "targets_global.parquet"
    edges_out = cache_path / "edges_2015_08.parquet"
    tx_out = cache_path / "transactions_sample.parquet"
    targets_df.to_parquet(targets_out, index=False)
    edges_df.to_parquet(edges_out, index=False)
    if not tx_sample_df.empty:
        tx_sample_df.to_parquet(tx_out, index=False)

    return {
        "repo": "fesevu/ethereum_fraud_dataset_by_activity",
        "targets_count": int(len(targets_df)),
        "scam_count": int((targets_df["is_scam"] == 1).sum()) if "is_scam" in targets_df else 0,
        "benign_count": int((targets_df["is_scam"] == 0).sum()) if "is_scam" in targets_df else 0,
        "edges_sample_count": int(len(edges_df)),
        "streamed_tx_count": int(len(tx_sample_df)),
        "targets_path": str(targets_out),
        "edges_path": str(edges_out),
        "tx_sample_path": str(tx_out),
    }


def load_diam_multigraph_dataset(
    subset: str = "EthereumP_graph_dict.npz",
    cache_dir: str | Path = "data/raw/diam",
    download_npz: bool = False,
) -> dict[str, Any]:
    """Load Tommy-DING/crypto-illicit-account-detection-multigraphs via datasets.load_dataset."""
    cache_path = Path(cache_dir)
    cache_path.mkdir(parents=True, exist_ok=True)

    ds_meta = load_dataset(
        "Tommy-DING/crypto-illicit-account-detection-multigraphs",
        split="train",
        streaming=True,
    )
    _ = next(iter(ds_meta))

    summary: dict[str, Any] = {
        "repo": "Tommy-DING/crypto-illicit-account-detection-multigraphs",
        "subset": subset,
        "downloaded": False,
    }

    if download_npz:
        local_npz = hf_hub_download(
            repo_id="Tommy-DING/crypto-illicit-account-detection-multigraphs",
            filename=subset,
            repo_type="dataset",
            local_dir=str(cache_path),
        )
        z = np.load(local_npz, allow_pickle=True)
        y = z["y"]
        edge_index = z["edge_index"]
        x = z["X"]
        summary.update(
            {
                "downloaded": True,
                "npz_path": str(local_npz),
                "num_nodes": int(x.shape[0]),
                "num_features": int(x.shape[1]),
                "num_edges": int(edge_index.shape[1]),
                "illicit_nodes": int((y == 1).sum()),
                "benign_nodes": int((y == 0).sum()),
                "unlabeled_nodes": int((y == -1).sum()),
            }
        )

    return summary