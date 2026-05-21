import type { ReactNode } from "react";
import { Activity, Gauge, TriangleAlert, Users } from "lucide-react";

import { formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PredictionsData } from "@/lib/types";

interface KpiProps {
  icon: ReactNode;
  label: string;
  value: string;
  sub: string;
  /** Optional icon-bubble tint; defaults to muted. */
  accent?: string;
}

function Kpi({ icon, label, value, sub, accent }: KpiProps) {
  return (
    <div className="rounded-lg border bg-card p-5">
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-md",
            accent ?? "bg-muted text-muted-foreground",
          )}
        >
          {icon}
        </span>
        <span className="text-sm font-medium text-muted-foreground">
          {label}
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}

/** Four headline metrics summarizing the prediction run. */
export function KpiCards({ data }: { data: PredictionsData }) {
  const preds = data.predictions;
  const total = preds.length;
  const high = preds.filter((p) => p.riskBand === "high").length;
  const avg = total
    ? preds.reduce((s, p) => s + p.churnProbability, 0) / total
    : 0;
  const { auc, accuracy } = data.meta.metrics;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Kpi
        icon={<Users className="h-5 w-5" />}
        label="Customers Scored"
        value={total.toLocaleString()}
        sub="In this prediction run"
      />
      <Kpi
        icon={<TriangleAlert className="h-5 w-5" />}
        label="High-Risk Customers"
        value={high.toLocaleString()}
        sub={`${formatPercent(total ? high / total : 0)} of customer base`}
        accent="bg-red-100 text-red-700"
      />
      <Kpi
        icon={<Activity className="h-5 w-5" />}
        label="Avg Churn Probability"
        value={formatPercent(avg, 1)}
        sub="Portfolio-wide mean"
      />
      <Kpi
        icon={<Gauge className="h-5 w-5" />}
        label="Model AUC"
        value={auc.toFixed(2)}
        sub={`${formatPercent(accuracy)} holdout accuracy`}
      />
    </div>
  );
}
