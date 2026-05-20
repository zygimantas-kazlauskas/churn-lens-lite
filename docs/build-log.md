# Build Log — Churn Lens Lite

An honest, phase-by-phase log of a **single-session build sprint**.

- **Date:** 2026-05-20
- **Duration:** one working session
- **Coding partner:** Claude Code (Claude Opus 4.7)
- **Human:** project owner / reviewer

No multi-day history is implied or fabricated. Each entry was written as the
phase completed. Where something was stubbed, mocked, or deferred, it says so.

---

## Phase A — Project structure

- Initialized git repository at the project root.
- Created the directory tree: `frontend/` (created later by `create-next-app`),
  `ml/`, `ml/data/`, `docs/`.
- Wrote root `README.md`, `.gitignore`, and `docs/` (`build-log.md`,
  `methodology.md`).
- `.gitignore` excludes the Telco CSV (`ml/data/*.csv`) — not redistributed —
  but **keeps** `predictions.json`, since that is the deployed data artifact.
- Defined the `predictions.json` schema up front as the contract between the ML
  script and the frontend (documented in `ml/README.md` and `methodology.md`).

## Phase B — Python training script

- Wrote `ml/requirements.txt` (pandas, numpy, scikit-learn, xgboost, shap).
- Wrote `ml/train.py`: loads the Telco CSV, coerces the known-bad `TotalCharges`
  blanks, one-hot encodes categoricals, trains XGBoost (80/20 stratified split),
  reports test ROC-AUC and accuracy, computes SHAP values, collapses one-hot
  SHAP contributions back onto original human-readable features, and emits
  `predictions.json` (cohort feature importance + per-customer top-3 drivers).
- Wrote `ml/generate_mock.py`: produces a structurally-identical
  `predictions.json` with **synthetic** data so the frontend is demoable before
  the real dataset is trained. Output is clearly marked `meta.source: "mock"`.
- Wrote `ml/README.md`: dataset source, setup, and how to run both scripts.
- Status: `train.py` is written but **not yet run** — it needs the real Telco
  CSV. The frontend is built against the mock output for this sprint.
