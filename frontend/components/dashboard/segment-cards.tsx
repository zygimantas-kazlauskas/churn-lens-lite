import { RISK_META, RISK_ORDER } from "@/lib/risk";
import { formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Prediction } from "@/lib/types";

/**
 * One action card per risk band — count, share, and the recommended
 * retention action (the "per-band action text card" decision).
 */
export function SegmentCards({
  predictions,
}: {
  predictions: Prediction[];
}) {
  const total = predictions.length;

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {RISK_ORDER.map((band) => {
        const meta = RISK_META[band];
        const count = predictions.filter((p) => p.riskBand === band).length;
        return (
          <div
            key={band}
            className={cn(
              "rounded-lg border border-l-4 bg-card p-5",
              meta.borderClass,
            )}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold">
                <span
                  className={cn("h-2.5 w-2.5 rounded-full", meta.dotClass)}
                />
                {meta.label} risk
              </span>
              <span className="text-xs text-muted-foreground">
                {meta.interpretation}
              </span>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-semibold tabular-nums">
                {count.toLocaleString()}
              </span>
              <span className="text-sm text-muted-foreground">
                customers · {formatPercent(total ? count / total : 0)}
              </span>
            </div>

            <p className="mt-4 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Recommended action
            </p>
            <p className="mt-1 text-sm text-foreground">
              {meta.recommendation}
            </p>
          </div>
        );
      })}
    </div>
  );
}
