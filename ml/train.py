"""
train.py - Churn Lens Lite offline training script.

Trains an XGBoost classifier on the IBM Telco Customer Churn dataset and emits
a static predictions.json consumed by the Next.js frontend.

This script is RUN ONCE, locally. It is NOT part of the deployed app.

Usage:
    python train.py

Expects:
    ./data/WA_Fn-UseC_-Telco-Customer-Churn.csv   (see README.md)

Outputs:
    ../frontend/public/data/predictions.json
"""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone

import numpy as np
import pandas as pd
import shap
from sklearn.metrics import accuracy_score, roc_auc_score
from sklearn.model_selection import train_test_split
from xgboost import XGBClassifier

# --- Paths -------------------------------------------------------------------
HERE = os.path.dirname(os.path.abspath(__file__))
DATA_CSV = os.path.join(HERE, "data", "WA_Fn-UseC_-Telco-Customer-Churn.csv")
OUTPUT_JSON = os.path.join(
    HERE, "..", "frontend", "public", "data", "predictions.json"
)

TARGET = "Churn"
ID_COL = "customerID"


# --- Risk bands (must match frontend/lib/risk.ts) ----------------------------
# Low [0, 0.3)   Medium [0.3, 0.6]   High (0.6, 1]
def risk_band(p: float) -> str:
    if p < 0.3:
        return "low"
    if p <= 0.6:
        return "medium"
    return "high"


def load_data() -> pd.DataFrame:
    if not os.path.exists(DATA_CSV):
        raise FileNotFoundError(
            f"Telco dataset not found at {DATA_CSV}\n"
            "Download 'WA_Fn-UseC_-Telco-Customer-Churn.csv' and place it in "
            "ml/data/. See ml/README.md for the source link."
        )
    df = pd.read_csv(DATA_CSV)
    # TotalCharges has blank strings for 11 brand-new customers (tenure == 0).
    df["TotalCharges"] = pd.to_numeric(
        df["TotalCharges"], errors="coerce"
    ).fillna(0.0)
    return df


def coerce_value(val):
    """Make a raw feature value JSON-friendly."""
    if isinstance(val, (np.floating, float)):
        return round(float(val), 2)
    if isinstance(val, (np.integer, int)):
        return int(val)
    return str(val)


def main() -> None:
    df = load_data()
    print(f"Loaded {len(df)} customers from {DATA_CSV}")

    ids = df[ID_COL].astype(str)
    y = (df[TARGET].astype(str).str.strip().str.lower() == "yes").astype(int)
    raw_features = df.drop(columns=[ID_COL, TARGET])

    # One-hot encode categoricals; numeric columns pass through unchanged.
    X = pd.get_dummies(raw_features, drop_first=False).astype(float)

    # Map every encoded column back to its original (human-readable) feature,
    # e.g. "Contract_Month-to-month" -> "Contract".
    original_cols = list(raw_features.columns)
    col_to_original: dict[str, str] = {}
    for enc in X.columns:
        match = None
        for orig in original_cols:
            if enc == orig or enc.startswith(orig + "_"):
                if match is None or len(orig) > len(match):
                    match = orig
        col_to_original[enc] = match if match is not None else enc

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = XGBClassifier(
        n_estimators=300,
        max_depth=4,
        learning_rate=0.05,
        subsample=0.9,
        colsample_bytree=0.9,
        eval_metric="logloss",
        random_state=42,
    )
    model.fit(X_train, y_train)

    # Metrics on the held-out test split.
    test_proba = model.predict_proba(X_test)[:, 1]
    auc = roc_auc_score(y_test, test_proba)
    acc = accuracy_score(y_test, (test_proba >= 0.5).astype(int))
    print(f"Test ROC-AUC: {auc:.4f}  |  Test accuracy: {acc:.4f}")

    # Score EVERY customer for the dashboard.
    all_proba = model.predict_proba(X)[:, 1]

    # SHAP values for per-row explanations.
    print("Computing SHAP values (this can take a minute)...")
    explainer = shap.TreeExplainer(model)
    shap_values = explainer.shap_values(X)
    if isinstance(shap_values, list):  # some versions return [class0, class1]
        shap_values = shap_values[1]
    shap_values = np.asarray(shap_values)

    # Collapse one-hot SHAP contributions back onto original features.
    enc_cols = list(X.columns)
    orig_index = {o: i for i, o in enumerate(original_cols)}
    collapsed = np.zeros((X.shape[0], len(original_cols)))
    for j, enc in enumerate(enc_cols):
        collapsed[:, orig_index[col_to_original[enc]]] += shap_values[:, j]

    # Global feature importance = mean(|collapsed SHAP|), top 7, normalized.
    global_imp = np.abs(collapsed).mean(axis=0)
    top_imp = np.argsort(global_imp)[::-1][:7]
    imp_sum = float(global_imp[top_imp].sum()) or 1.0
    feature_importance = [
        {
            "feature": original_cols[i],
            "importance": round(float(global_imp[i]) / imp_sum, 4),
        }
        for i in top_imp
    ]

    # Per-row top-3 contributing features.
    raw_reset = raw_features.reset_index(drop=True)
    predictions = []
    for row in range(X.shape[0]):
        contribs = collapsed[row]
        top3 = np.argsort(np.abs(contribs))[::-1][:3]
        top_features = []
        for fi in top3:
            fname = original_cols[fi]
            shap_v = float(contribs[fi])
            top_features.append(
                {
                    "feature": fname,
                    "value": coerce_value(raw_reset.iloc[row][fname]),
                    "impact": round(abs(shap_v), 4),
                    "direction": "increases" if shap_v >= 0 else "decreases",
                }
            )
        p = float(all_proba[row])
        predictions.append(
            {
                "customerID": ids.iloc[row],
                "churnProbability": round(p, 4),
                "riskBand": risk_band(p),
                "topFeatures": top_features,
            }
        )

    output = {
        "meta": {
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "source": "telco-customer-churn",
            "model": "XGBoost",
            "nCustomers": len(predictions),
            "metrics": {
                "auc": round(float(auc), 4),
                "accuracy": round(float(acc), 4),
            },
            "riskBands": {
                "low": [0, 0.3],
                "medium": [0.3, 0.6],
                "high": [0.6, 1],
            },
        },
        "featureImportance": feature_importance,
        "predictions": predictions,
    }

    os.makedirs(os.path.dirname(OUTPUT_JSON), exist_ok=True)
    with open(OUTPUT_JSON, "w", encoding="utf-8") as f:
        json.dump(output, f, separators=(",", ":"))
    size_kb = os.path.getsize(OUTPUT_JSON) / 1024
    print(
        f"Wrote {len(predictions)} predictions to "
        f"{os.path.normpath(OUTPUT_JSON)} ({size_kb:.0f} KB)"
    )


if __name__ == "__main__":
    main()
