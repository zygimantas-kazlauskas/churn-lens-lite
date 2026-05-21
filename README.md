# Churn Lens Lite

A compact, full-stack **customer-churn analytics demo**. It scores every
customer in a telecom dataset for churn risk, sorts them into traffic-light
risk bands, and explains *why* each one is at risk using SHAP feature
attributions — all in a fast, deploy-anywhere Next.js dashboard.

> **Honest framing.** This is a deliberately small portfolio piece, built
> across **two focused sessions** — 2026-05-20 (scaffold + ML scripts) and
> 2026-05-21 (dashboard + polish) — with **Claude Code** (Claude Opus 4.7) and
> **Cursor** as AI coding partners. The phase-by-phase
> [`docs/build-log.md`](docs/build-log.md) records what was built, what broke,
> and what was deferred. No multi-day history is implied or padded.
>
> The churn-modeling *approach* draws on methodology I developed during an
> earlier industry engagement — a LUISS Grand Challenge project with **Fater**
> (the Procter & Gamble–Angelini joint venture). That work is under NDA: this
> repository shares **none** of its data, code, or findings — only the general
> methodology, re-applied here to the public IBM Telco Customer Churn dataset.

## What it does

- **KPI summary** — customers scored, high-risk count, average churn
  probability, and model AUC.
- **Risk distribution** — customers per traffic-light band (green / amber /
  red).
- **Global feature importance** — what drives churn across the whole base.
- **Retention segments** — a per-band card with a recommended action.
- **Customer table** — per-customer churn probability, risk band, and the
  top-3 SHAP drivers shown inline. Searchable by ID, filterable by band,
  paginated, and exportable to CSV.

## Architecture

The ML model runs **offline, once**. [`ml/train.py`](ml/train.py) trains an
XGBoost classifier on the IBM Telco Customer Churn dataset and writes a static
`frontend/public/data/predictions.json`. The Next.js app fetches that JSON on
the client and renders the dashboard.

There is **no runtime backend, no Python server, no live inference** — a
deliberate trade-off that keeps deployment to Vercel alone.

```
Telco CSV ──► ml/train.py (offline, once) ──► predictions.json ──► Next.js (Vercel)
```

## Tech stack

| Layer          | Tools                                                       |
| -------------- | ----------------------------------------------------------- |
| Frontend       | Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn/ui |
| Charts / icons | Recharts, lucide-react                                       |
| Offline ML     | Python — XGBoost, SHAP, pandas, scikit-learn                 |
| Deploy         | Vercel (frontend only)                                      |

## Project structure

```
churn-lens-lite/
├── frontend/                       # Next.js 14 app — the deployed artifact
│   ├── app/                        # routes, layout
│   ├── components/
│   │   ├── dashboard/              # KPI cards, charts, table, segment cards
│   │   └── ui/                     # shadcn/ui primitives
│   ├── lib/                        # types, risk model, data loader, helpers
│   └── public/data/predictions.json
├── ml/                             # one-time training — NOT deployed
│   ├── train.py                    # real predictions (needs the Telco CSV)
│   ├── generate_mock.py            # synthetic predictions
│   ├── requirements.txt
│   └── data/                       # place the Telco CSV here
├── docs/
│   ├── build-log.md                # honest phase-by-phase log
│   └── methodology.md              # modeling approach
└── README.md
```

## Running locally

```bash
git clone <repo-url>
cd churn-lens-lite/frontend
npm install
npm run dev
```

Open <http://localhost:3000>. The repo ships with a working
`predictions.json`, so the frontend runs **without Python**.

## Regenerating predictions

The bundled `predictions.json` is **synthetic mock data** until `train.py` is
run on the real dataset. To regenerate it:

```bash
cd ml
python -m venv .venv
.venv\Scripts\activate            # Windows PowerShell
# source .venv/bin/activate       # macOS / Linux
pip install -r requirements.txt

python generate_mock.py           # synthetic data (no dataset needed)
# — or, with the real Telco CSV in ml/data/ —
python train.py                   # real XGBoost + SHAP predictions
```

The `meta.source` field in `predictions.json` records which you are looking at
(`"mock"` vs `"telco-customer-churn"`). See [`ml/README.md`](ml/README.md) for
the dataset source.

## Deployment (Vercel)

The Next.js app lives in `frontend/`, **not** the repo root.

> ⚠️ In the Vercel project settings, set **Root Directory** to `frontend` —
> otherwise the build will not find the Next.js app.

## What's next

Known limitations, stated honestly:

- **Synthetic data only** — `train.py` is written but has not yet been run on
  the real Telco dataset; the live numbers are mock.
- **No tests** — there is no automated test coverage yet.
- **Customer table** — fixed sort (churn probability, descending); no
  click-to-sort columns.
- **Pagination** — basic Prev / Next only; no jump-to-page.
- **Feature importance is cohort-level** — precomputed once at training time,
  not per-segment.

A **v2** would: run `train.py` on the real dataset for true metrics; add
click-to-sort and jump-to-page (or virtualized rows) to the table; add a unit
and component test suite; and explore per-segment driver breakdowns.

## About

Built by **Žygimantas Kazlauskas** — a portfolio demo pairing applied ML with
a clean, honest full-stack delivery.

<!-- TODO: confirm final LinkedIn handle before publishing -->
🔗 [LinkedIn](https://www.linkedin.com/in/zygimantas-kazlauskas)
