from __future__ import annotations
from sklearn.linear_model import LogisticRegression

def make_logistic_regression(random_state: int = 42) -> LogisticRegression:
    return LogisticRegression(max_iter=1000, class_weight="balanced", random_state=random_state)