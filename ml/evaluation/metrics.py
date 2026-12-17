"""Evaluation metrics, ROC/PR curves, and confusion matrix builders."""

from __future__ import annotations
from typing import Any
import numpy as np
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    confusion_matrix,
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)


def compute_classification_report(
    y_true: np.ndarray,
    y_prob: np.ndarray,
    threshold: float = 0.5,
) -> dict[str, Any]:
    y_pred = (y_prob >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred, labels=[0, 1]).ravel()

    fpr, tpr, _ = roc_curve(y_true, y_prob)
    prec_curve, rec_curve, _ = precision_recall_curve(y_true, y_prob)

    # Downsample curves to 32 points for crisp Recharts rendering
    roc_idx = np.linspace(0, len(fpr) - 1, min(32, len(fpr)), dtype=int)
    pr_idx = np.linspace(0, len(rec_curve) - 1, min(32, len(rec_curve)), dtype=int)

    return {
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "precision": float(precision_score(y_true, y_pred, zero_division=0)),
        "recall": float(recall_score(y_true, y_pred, zero_division=0)),
        "f1Score": float(f1_score(y_true, y_pred, zero_division=0)),
        "rocAuc": float(roc_auc_score(y_true, y_prob)),
        "prAuc": float(average_precision_score(y_true, y_prob)),
        "confusionMatrix": {"tp": int(tp), "tn": int(tn), "fp": int(fp), "fn": int(fn)},
        "rocCurve": [
            {"fpr": round(float(fpr[i]), 4), "tpr": round(float(tpr[i]), 4)}
            for i in roc_idx
        ],
        "prCurve": sorted(
            [
                {"recall": round(float(rec_curve[i]), 4), "precision": round(float(prec_curve[i]), 4)}
                for i in pr_idx
            ],
            key=lambda d: d["recall"],
        ),
    }