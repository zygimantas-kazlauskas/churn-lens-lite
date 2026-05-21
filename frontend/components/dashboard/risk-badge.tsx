import { RISK_META } from "@/lib/risk";
import { cn } from "@/lib/utils";
import type { RiskBand } from "@/lib/types";

/** Traffic-light risk-band pill — green / amber / red, with a leading dot. */
export function RiskBadge({
  band,
  className,
}: {
  band: RiskBand;
  className?: string;
}) {
  const meta = RISK_META[band];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        meta.badgeClass,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotClass)} />
      {meta.label}
    </span>
  );
}
