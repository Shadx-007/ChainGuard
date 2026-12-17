"""Zero-dependency pure-Python evaluator for XGBoost JSON binary:logistic models."""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path


def _to_f32(value: float) -> float:
    return struct.unpack("f", struct.pack("f", value))[0]


class PureXGBoostBinaryClassifier:
    """Evaluates an exported XGBoost binary:logistic JSON model using Python stdlib only."""

    def __init__(self, model_path: str | Path, importances_path: str | Path | None = None) -> None:
        raw = json.loads(Path(model_path).read_text(encoding="utf-8"))
        learner = raw["learner"]
        raw_bs = str(learner["learner_model_param"]["base_score"]).strip("[]")
        p0 = float(raw_bs)
        self.base_margin = math.log(p0 / (1.0 - p0)) if 0.0 < p0 < 1.0 else 0.0
        self.trees = learner["gradient_booster"]["model"]["trees"]
        for tree in self.trees:
            tree["split_conditions"] = [_to_f32(float(v)) for v in tree["split_conditions"]]
            tree["base_weights"] = [_to_f32(float(v)) for v in tree["base_weights"]]
        if importances_path and Path(importances_path).exists():
            self.feature_importances_ = json.loads(Path(importances_path).read_text(encoding="utf-8"))
        else:
            self.feature_importances_ = []

    def predict_proba_one(self, row: list[float]) -> float:
        f32_row = [_to_f32(float(v)) for v in row]
        margin = _to_f32(self.base_margin)
        for tree in self.trees:
            lc = tree["left_children"]
            rc = tree["right_children"]
            si = tree["split_indices"]
            sc = tree["split_conditions"]
            dl = tree["default_left"]
            bw = tree["base_weights"]
            idx = 0
            while lc[idx] != -1:
                val = f32_row[si[idx]]
                if math.isnan(val):
                    idx = lc[idx] if dl[idx] else rc[idx]
                elif val < sc[idx]:
                    idx = lc[idx]
                else:
                    idx = rc[idx]
            margin = _to_f32(margin + bw[idx])
        if margin >= 0:
            z = math.exp(-margin)
            return 1.0 / (1.0 + z)
        z = math.exp(margin)
        return z / (1.0 + z)
