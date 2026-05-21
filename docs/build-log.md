# Build Log — Churn Lens Lite

An honest, phase-by-phase log of a short, focused build.

- **Sessions:** two focused sessions — **2026-05-20** (Phases A–D) and
  **2026-05-21** (Phases E–F).
- **Coding partners:** Claude Code (Claude Opus 4.7) and Cursor.
- **Human:** project owner / reviewer.

No multi-day history is implied or padded. Each entry records what was
actually built — including what broke and what was deferred.

---

## Phase A — Project structure · 2026-05-20

- Initialized the git repository at the project root.
- Created the directory tree: `frontend/` (filled in later by
  `create-next-app`), `ml/`, `ml/data/`, `docs/`.
- Wrote the root `README.md`, `.gitignore`, and `docs/` (`build-log.md`,
  `methodology.md`).
- `.gitignore` excludes the Telco CSV (`ml/data/*.csv`) — not redistributed —
  but **keeps** `predictions.json`, since that is the deployed data artifact.
- Defined the `predictions.json` schema up front as the contract between the
  ML script and the frontend (documented in `ml/README.md` and
  `methodology.md`).

## Phase B — Python training script · 2026-05-20

- Wrote `ml/requirements.txt` (pandas, numpy, scikit-learn, xgboost, shap).
- Wrote `ml/train.py`: loads the Telco CSV, coerces the known-bad
  `TotalCharges` blanks, one-hot encodes categoricals, trains XGBoost (80/20
  stratified split), reports test ROC-AUC and accuracy, computes SHAP values,
  collapses one-hot SHAP contributions back onto original human-readable
  features, and emits `predictions.json` (cohort feature importance +
  per-customer top-3 drivers).
- Wrote `ml/generate_mock.py`: produces a structurally-identical
  `predictions.json` with **synthetic** data so the frontend is demoable
  before the real dataset is trained. Output is clearly marked
  `meta.source: "mock"`.
- Wrote `ml/README.md`: dataset source, setup, and how to run both scripts.
- Status: `train.py` is written but **not yet run** — it needs the real Telco
  CSV. The frontend is built against the mock output.

## Phase C — Next.js app scaffold · 2026-05-20

- Created `frontend/` with `create-next-app`: Next.js 14 (App Router),
  TypeScript, Tailwind CSS, and ESLint.
- Added the Geist Sans / Mono local fonts and set the app metadata
  (title, description) in `app/layout.tsx`.
- Configured `tailwind.config.ts` and `globals.css` with a CSS-variable
  design-token system (the shadcn/ui colour palette).

## Phase D — UI primitives & data artifact · 2026-05-20

- Initialized shadcn/ui (`components.json`) and added the base primitives the
  dashboard would need: `Card`, `Button`, `Badge`.
- Added `lib/utils.ts` with the `cn()` class-merge helper.
- Placed the generated `predictions.json` into `frontend/public/data/` so the
  app had real data to render against before any dashboard work began.
- Verified the dev server boots clean on the `create-next-app` starter page —
  the checkpoint for Phase E.

> Phases A–D shipped together in the scaffold commit `2fec9f2`; the Phase C and
> D entries here were reconstructed from that commit rather than logged live.

## Phase E — Dashboard build · 2026-05-21

The actual dashboard. Three design decisions were settled before coding:
traffic-light risk colours, all three SHAP drivers shown inline per table row,
and a per-band recommended-action card. Work was committed in milestones
rather than one lump:

- **Lib layer** (`3994fa5`) — `types.ts` (the `predictions.json` contract),
  `risk.ts` (band thresholds + traffic-light metadata), `data.ts` (client-side
  loader), `format.ts` (display helpers), `csv.ts` (CSV export).
- **Components** (`5e498cb`) — KPI cards, the risk-distribution and
  feature-importance charts (Recharts), per-band segment cards, and the
  searchable / band-filterable / paginated customer table with inline SHAP
  driver chips and CSV export.
- **Page assembly** (`179f19f`) — wired every section into `app/page.tsx`.
- **Cleanup** (`21d3d99`) — removed dead code: an unused `extractCustomerIds`
  CSV-upload helper (and amended the lib-layer commit so its message no longer
  advertised an upload path that never shipped), plus an orphaned shadcn
  `Badge` primitive superseded by the custom `RiskBadge`.

A network drop interrupted the session mid-phase; work resumed cleanly from
the last checkpoint commit, with no lost or duplicated work.

**What went wrong — the cleanup false alarm.** After the orphaned `Badge` was
deleted, the running dev server threw `Module not found: ./ui/badge`. It
looked like a real broken import — but it was not. A grep, a clean `tsc`, and
a passing production build all confirmed that nothing imported the deleted
file. The real cause was a stale dev-server cache: the history rewrite used
`git reset --hard`, which swapped files underneath a *running* dev server,
leaving its incremental compiler with a deleted module still in its graph.
Wiping `.next` and restarting cleared it — no code change was required.

**What was learned.**

- Don't trust a dev-server error overlay over a clean build + grep — verify
  the premise before "fixing" it.
- Rewriting git history under a live dev server invites phantom errors; stop
  the server first.
- No empty "fix" commit was made — there was nothing to fix, and a fictional
  commit would have undermined an otherwise honest history.

## Phase F — Polish & final docs · 2026-05-21

- Re-verified the dashboard end to end with a Chrome DevTools Protocol smoke
  test: **zero** console errors, warnings, and uncaught exceptions, and
  working interactions (band filter, pagination, ID search).
- Rewrote the root `README.md` — an accurate feature description (the earlier
  draft still described a CSV-upload feature that was cut), honest framing,
  tech stack, run/regenerate instructions, and a "What's next" section listing
  the real limitations.
- Finalized this build log — added Phases C–F and corrected the header to two
  sessions across two days, matching the git commit dates.
- No deployment performed; the GitHub push and Vercel setup are handled
  separately by the project owner.

**What was learned.** Writing the docs surfaced doc drift: the README — and
still `methodology.md` — described the cut CSV-upload feature. The README is
now fixed; `methodology.md` is flagged for a follow-up. A doc pass belongs in
the same change that removes a feature, not a phase later.
