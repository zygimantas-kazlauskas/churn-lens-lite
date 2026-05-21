"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { RiskBadge } from "./risk-badge";
import { RISK_META, RISK_ORDER } from "@/lib/risk";
import { downloadCsv, predictionsToCsv } from "@/lib/csv";
import { featureLabel, formatFeatureValue, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Prediction, RiskBand, TopFeature } from "@/lib/types";

const PAGE_SIZE = 10;

type BandFilter = "all" | RiskBand;

/** Inline SHAP driver chip — red (raises risk) or green (lowers risk). */
function DriverChip({ feature }: { feature: TopFeature }) {
  const raises = feature.direction === "increases";
  const Icon = raises ? ArrowUp : ArrowDown;
  return (
    <span
      title={`${featureLabel(feature.feature)} = ${formatFeatureValue(
        feature.value,
      )} — ${feature.direction} churn risk`}
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium",
        raises
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-emerald-200 bg-emerald-50 text-emerald-700",
      )}
    >
      <Icon className="h-3 w-3" />
      {featureLabel(feature.feature)}
    </span>
  );
}

/**
 * Searchable, band-filterable, paginated customer prediction table with
 * inline SHAP driver chips. Rows are sorted by churn probability (desc).
 */
export function CustomerTable({
  predictions,
}: {
  predictions: Prediction[];
}) {
  const [query, setQuery] = useState("");
  const [band, setBand] = useState<BandFilter>("all");
  const [page, setPage] = useState(0);

  const counts = useMemo(() => {
    const c: Record<BandFilter, number> = {
      all: predictions.length,
      high: 0,
      medium: 0,
      low: 0,
    };
    for (const p of predictions) c[p.riskBand]++;
    return c;
  }, [predictions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return predictions
      .filter((p) => (band === "all" ? true : p.riskBand === band))
      .filter((p) => (q ? p.customerID.toLowerCase().includes(q) : true))
      .sort((a, b) => b.churnProbability - a.churnProbability);
  }, [predictions, query, band]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const start = safePage * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);

  /** Apply a filter change and jump back to the first page. */
  function withReset(change: () => void) {
    change();
    setPage(0);
  }

  const filterButtons: { key: BandFilter; label: string }[] = [
    { key: "all", label: "All" },
    ...RISK_ORDER.map((b) => ({ key: b, label: RISK_META[b].label })),
  ];

  return (
    <div className="rounded-lg border bg-card">
      <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {filterButtons.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => withReset(() => setBand(f.key))}
              className={cn(
                "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                band === f.key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-background text-muted-foreground hover:bg-muted",
              )}
            >
              {f.label}
              <span className="ml-1 tabular-nums opacity-70">
                {counts[f.key].toLocaleString()}
              </span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => withReset(() => setQuery(e.target.value))}
              placeholder="Search customer ID…"
              className="h-9 w-full rounded-md border bg-background pl-8 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-56"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadCsv(
                `churn-predictions${band === "all" ? "" : `-${band}`}.csv`,
                predictionsToCsv(filtered),
              )
            }
          >
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-2.5 font-medium">Customer ID</th>
              <th className="px-4 py-2.5 font-medium">Churn Probability</th>
              <th className="px-4 py-2.5 font-medium">Risk</th>
              <th className="px-4 py-2.5 font-medium">Top Drivers</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-10 text-center text-muted-foreground"
                >
                  No customers match the current filters.
                </td>
              </tr>
            ) : (
              rows.map((p) => (
                <tr
                  key={p.customerID}
                  className="border-b last:border-0 hover:bg-muted/40"
                >
                  <td className="px-4 py-3 font-mono text-xs">
                    {p.customerID}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="w-10 text-right font-medium tabular-nums">
                        {formatPercent(p.churnProbability)}
                      </span>
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${p.churnProbability * 100}%`,
                            backgroundColor: RISK_META[p.riskBand].color,
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <RiskBadge band={p.riskBand} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {p.topFeatures.map((f) => (
                        <DriverChip key={f.feature} feature={f} />
                      ))}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 border-t p-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span>
          {filtered.length === 0
            ? "No results"
            : `Showing ${start + 1}–${Math.min(
                start + PAGE_SIZE,
                filtered.length,
              )} of ${filtered.length.toLocaleString()}`}
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={safePage === 0}
            onClick={() => setPage(safePage - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </Button>
          <span className="tabular-nums">
            Page {safePage + 1} of {pageCount}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={safePage >= pageCount - 1}
            onClick={() => setPage(safePage + 1)}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
