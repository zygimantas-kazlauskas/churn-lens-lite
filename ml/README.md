# ml/ — Offline training

One-time training code. **Not deployed.** Runs locally to produce
`../frontend/public/data/predictions.json`.

## The dataset

This project uses the **IBM Telco Customer Churn** dataset (7,043 customers).

- File: `WA_Fn-UseC_-Telco-Customer-Churn.csv`
- Source: <https://www.kaggle.com/datasets/blastchar/telco-customer-churn>
- Place it at: `ml/data/WA_Fn-UseC_-Telco-Customer-Churn.csv`

The CSV is **not committed** to the repo (see the root `.gitignore`).

## Setup

```
python -m venv .venv
.venv\Scripts\activate          # Windows PowerShell
# source .venv/bin/activate     # macOS / Linux
pip install -r requirements.txt
```

## Scripts

### `train.py` — real predictions

Trains XGBoost on the Telco CSV, computes SHAP explanations, and writes
`predictions.json`. Requires the dataset above.

```
python train.py
```

### `generate_mock.py` — synthetic predictions

Produces a structurally-identical `predictions.json` with **synthetic** data so
the frontend is demoable without the dataset. Used during the build sprint.

```
python generate_mock.py
```

## Output schema (`predictions.json`)

| Key                 | Description                                                          |
|---------------------|----------------------------------------------------------------------|
| `meta`              | timestamp, `source` (`mock` \| `telco-customer-churn`), model, customer count, test metrics, risk-band thresholds |
| `featureImportance` | cohort-level top features, normalized (`{ feature, importance }`)     |
| `predictions[]`     | per customer: `customerID`, `churnProbability`, `riskBand`, `topFeatures[]` |
| `topFeatures[]`     | top-3 drivers: `{ feature, value, impact, direction }`               |

This schema is the contract with the frontend (`frontend/lib/types.ts`).
