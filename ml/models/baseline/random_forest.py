from __future__ import annotations
from sklearn.ensemble import RandomForestClassifier

def make_random_forest(random_state: int = 42) -> RandomForestClassifier:
    return RandomForestClassifier(
        n_estimators=250,
        max_depth=16,
        min_samples_leaf=2,
        class_weight="balanced",
        n_jobs=-1,
        random_state=random_state,
    )