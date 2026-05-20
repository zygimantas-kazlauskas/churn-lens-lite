"""
generate_mock.py - Churn Lens Lite synthetic data generator.

Produces a structurally-real predictions.json so the frontend is fully
demoable BEFORE the real Telco dataset has been trained with train.py.

All numbers here are SYNTHETIC. Replace by running train.py on the real
dataset. Run once, locally - NOT part of the deployed app.

Usage:
    python generate_mock.py

Outputs:
    ../frontend/public/data/predictions.json
"""

from __future__ import annotations

import json
import os
import random
import string
from datetime import datetime, timezone

random.seed(42)

HERE = os.path.dirname(os.path.abspath(__file__))
OUTPUT_JSON = os.path.join(
    HERE, "..", "frontend", "public", "data", "predictions.json"
)

N_CUSTOMERS = 7043  # matches the real Telco dataset row count

# Feature pools mirror the real Telco Customer Churn schema.
CONTRACTS = ["Month-to-month", "One year", "Two year"]
INTERNET = ["Fiber optic", "DSL", "No"]
PAYMENT = [
    "Electronic check",
    "Mailed check",
    "Bank transfer (automatic)",
    "Credit card (automatic)",
]
YES_NO = ["Yes", "No"]


def risk_band(p: float) -> str:
    if p < 0.3:
        return "low"
    if p <= 0.6:
        return "medium"
    return "high"


def make_customer(used_ids: set[str]) -> dict:
    while True:
        cid = (
            f"{random.randint(1000, 9999)}-"
            f"{''.join(random.choices(string.ascii_uppercase, k=5))}"
        )
        if cid not in used_ids:
            used_ids.add(cid)
            break

    contract = random.choices(CONTRACTS, weights=[55, 21, 24])[0]
    tenure = random.randint(0, 72)
    internet = random.choices(INTERNET, weights=[44, 34, 22])[0]
    payment = random.choices(PAYMENT, weights=[34, 23, 22, 21])[0]
    has_internet = internet != "No"
    tech_support = random.choice(YES_NO) if has_internet else "No internet service"
    online_security = (
        random.choice(YES_NO) if has_internet else "No internet service"
    )
    monthly = round(random.uniform(18.25, 118.75), 2)

    # Synthetic per-feature churn contributions (stand in for SHAP values).
    # Tuned so the cohort churn rate lands near the real Telco rate (~25%).
    contribs = {
        "Contract": {
            "Month-to-month": 0.24,
            "One year": -0.05,
            "Two year": -0.14,
        }[contract],
        "tenure": (1 - tenure / 72) * 0.22 - 0.11,
        "InternetService": {
            "Fiber optic": 0.14,
            "DSL": -0.01,
            "No": -0.11,
        }[internet],
        "PaymentMethod": 0.11 if payment == "Electronic check" else -0.03,
        "TechSupport": 0.07 if tech_support == "No" else -0.03,
        "OnlineSecurity": 0.06 if online_security == "No" else -0.03,
        "MonthlyCharges": (monthly - 65) / 55 * 0.05,
    }

    prob = 0.17 + sum(contribs.values()) + random.gauss(0, 0.07)
    prob = min(0.985, max(0.012, prob))

    values = {
        "Contract": contract,
        "tenure": tenure,
        "InternetService": internet,
        "PaymentMethod": payment,
        "TechSupport": tech_support,
        "OnlineSecurity": online_security,
        "MonthlyCharges": monthly,
    }
    top3 = sorted(contribs.items(), key=lambda kv: abs(kv[1]), reverse=True)[:3]
    top_features = [
        {
            "feature": f,
            "value": values[f],
            "impact": round(abs(c), 4),
            "direction": "increases" if c >= 0 else "decreases",
        }
        for f, c in top3
    ]

    return {
        "record": {
            "customerID": cid,
            "churnProbability": round(prob, 4),
            "riskBand": risk_band(prob),
            "topFeatures": top_features,
        },
        "contribs": contribs,
    }


def main() -> None:
    used_ids: set[str] = set()
    predictions = []
    importance_acc: dict[str, float] = {}

    for _ in range(N_CUSTOMERS):
        c = make_customer(used_ids)
        predictions.append(c["record"])
        for feat, val in c["contribs"].items():
            importance_acc[feat] = importance_acc.get(feat, 0.0) + abs(val)

    ranked = sorted(importance_acc.items(), key=lambda kv: kv[1], reverse=True)
    ranked = ranked[:7]
    total = sum(v for _, v in ranked) or 1.0
    feature_importance = [
        {"feature": f, "importance": round(v / total, 4)} for f, v in ranked
    ]

    n = len(predictions)
    churn_count = sum(1 for p in predictions if p["churnProbability"] >= 0.5)
    bands = {"low": 0, "medium": 0, "high": 0}
    for p in predictions:
        bands[p["riskBand"]] += 1

    output = {
        "meta": {
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "source": "mock",
            "model": "XGBoost (synthetic placeholder)",
            "nCustomers": n,
            "metrics": {"auc": 0.84, "accuracy": 0.80},
            "riskBands": {
                "low": [0, 0.3],
                "medium": [0.3, 0.6],
                "high": [0.6, 1],
            },
            "note": (
                "Synthetic mock data from generate_mock.py. Run train.py on "
                "the real Telco dataset to replace it."
            ),
        },
        "featureImportance": feature_importance,
        "predictions": predictions,
    }

    os.makedirs(os.path.dirname(OUTPUT_JSON), exist_ok=True)
    with open(OUTPUT_JSON, "w", encoding="utf-8") as f:
        json.dump(output, f, separators=(",", ":"))
    size_kb = os.path.getsize(OUTPUT_JSON) / 1024

    print(f"Mock churn rate (p>=0.5): {churn_count / n:.1%}")
    print(
        f"Risk bands -> low {bands['low']} ({bands['low'] / n:.0%})  "
        f"medium {bands['medium']} ({bands['medium'] / n:.0%})  "
        f"high {bands['high']} ({bands['high'] / n:.0%})"
    )
    print(
        f"Wrote {n} mock predictions to "
        f"{os.path.normpath(OUTPUT_JSON)} ({size_kb:.0f} KB)"
    )


if __name__ == "__main__":
    main()
