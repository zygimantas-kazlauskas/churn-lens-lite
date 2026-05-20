# Methodology — Churn Lens Lite

## Scope

This documents the modeling approach for the **single-day sprint** version of
Churn Lens Lite. The model runs offline; the deployed app only reads its output
(`predictions.json`).

## Dataset

**IBM Telco Customer Churn** — 7,043 customers, 19 behavioral/account features
plus a binary `Churn` label. Features include contract type, tenure, internet
service, payment method, monthly charges, and add-on services
(online security, tech support, streaming, etc.).

## Preprocessing (`ml/train.py`)

1. `TotalCharges` contains blank strings for 11 customers with `tenure == 0`;
   coerced to numeric and filled with `0`.
2. `Churn` (`"Yes"`/`"No"`) mapped to `1`/`0`.
3. `customerID` held aside for output, dropped from the feature matrix.
4. Categorical features one-hot encoded; numeric features pass through unchanged.

## Model

**XGBoost** (`XGBClassifier`) — gradient-boosted decision trees. Chosen for
strong tabular performance, native handling of mixed feature types, and fast,
exact SHAP explanations via `TreeExplainer`.

- 300 trees, max depth 4, learning rate 0.05, subsample/colsample 0.9.
- 80/20 stratified train/test split; metrics reported on the held-out test set.
- All 7,043 customers are then scored for the dashboard.

## Evaluation

Reported in `predictions.json` → `meta.metrics`: ROC-AUC and accuracy on the
test split. When `meta.source` is `"mock"`, these are placeholder values — run
`train.py` on the real dataset for true metrics.

## Explainability

- **Per-customer:** SHAP values are computed on the one-hot matrix, then summed
  back onto the original features (e.g. all `Contract_*` columns collapse into
  `Contract`). The 3 features with the largest absolute contribution per
  customer are stored as `topFeatures`, each tagged with a direction
  (`increases` / `decreases` churn risk).
- **Cohort-level:** global feature importance = mean absolute SHAP per feature,
  top 7, normalized to sum to 1.

## Risk bands

| Band   | Probability range | Interpretation    |
|--------|-------------------|-------------------|
| Low    | `[0, 0.3)`        | Stable            |
| Medium | `[0.3, 0.6]`      | Watch / nurture   |
| High   | `(0.6, 1]`        | Intervene         |

A probability of exactly `0.6` falls in **Medium**. Thresholds are mirrored in
`frontend/lib/risk.ts` and `predictions.json` → `meta.riskBands`.

## Limitations

- No hyperparameter search or cross-validation — fixed, sensible defaults.
- No probability calibration; values are raw model outputs.
- Cohort feature importance is static, computed once at training time.
- Custom CSV upload in the app is matched against precomputed scores; there is
  no live inference.
