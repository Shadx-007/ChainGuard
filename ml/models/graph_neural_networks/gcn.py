"""PyTorch Graph Convolutional Network (GCN) classifier for Ethereum wallets."""

from __future__ import annotations
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F


class CosineSimilarityGCN(nn.Module):
    """2-layer GCN operating over normalized k-NN / transaction affinity adjacency."""

    def __init__(self, in_features: int, hidden_dim: int = 48, dropout: float = 0.25) -> None:
        super().__init__()
        self.lin1 = nn.Linear(in_features, hidden_dim)
        self.lin2 = nn.Linear(hidden_dim, hidden_dim // 2)
        self.head = nn.Linear(hidden_dim // 2, 1)
        self.dropout = dropout

    def forward(self, x: torch.Tensor, adj_norm: torch.Tensor) -> torch.Tensor:
        h = torch.mm(adj_norm, x)
        h = F.relu(self.lin1(h))
        h = F.dropout(h, p=self.dropout, training=self.training)
        h = torch.mm(adj_norm, h)
        h = F.relu(self.lin2(h))
        return self.head(h).squeeze(-1)


def build_knn_normalized_adj(x_norm: np.ndarray, k: int = 8) -> torch.Tensor:
    """Build symmetric normalized affinity adjacency D^-1/2 (A + I) D^-1/2."""
    x_t = torch.from_numpy(x_norm).float()
    norms = F.normalize(x_t, p=2, dim=1)
    sim = torch.mm(norms, norms.t())
    _, topk_idx = torch.topk(sim, k=min(k + 1, x_t.shape[0]), dim=1)
    n = x_t.shape[0]
    adj = torch.eye(n)
    row_idx = torch.arange(n).unsqueeze(1).expand_as(topk_idx)
    adj[row_idx, topk_idx] = 1.0
    adj = torch.maximum(adj, adj.t())
    deg = adj.sum(dim=1)
    deg_inv_sqrt = torch.pow(deg.clamp(min=1.0), -0.5)
    d_mat = torch.diag(deg_inv_sqrt)
    return torch.mm(torch.mm(d_mat, adj), d_mat)