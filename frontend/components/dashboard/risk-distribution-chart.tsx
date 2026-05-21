"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { RISK_META, RISK_ORDER } from "@/lib/risk";
import { formatPercent } from "@/lib/format";
import type { Prediction } from "@/lib/types";

interface Datum {
  label: string;
  count: number;
  share: number;
  color: string;
}

/** Props Recharts injects into a custom Tooltip `content` element. */
interface InjectedTooltip {
  active?: boolean;
  payload?: { payload: Datum }[];
}

function DistroTooltip({ active, payload }: InjectedTooltip) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-popover-foreground">{d.label} risk</p>
      <p className="text-muted-foreground">
        {d.count.toLocaleString()} customers · {formatPercent(d.share)}
      </p>
    </div>
  );
}

const AXIS_TICK = { fontSize: 12, fill: "hsl(215.4 16.3% 46.9%)" };

/** Vertical bar chart of customer counts per traffic-light risk band. */
export function RiskDistributionChart({
  predictions,
}: {
  predictions: Prediction[];
}) {
  const total = predictions.length;
  const data: Datum[] = RISK_ORDER.map((band) => {
    const count = predictions.filter((p) => p.riskBand === band).length;
    return {
      label: RISK_META[band].label,
      count,
      share: total ? count / total : 0,
      color: RISK_META[band].color,
    };
  });

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
        <CartesianGrid vertical={false} stroke="hsl(214.3 31.8% 91.4%)" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS_TICK} />
        <YAxis
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          tick={AXIS_TICK}
          width={48}
        />
        <Tooltip
          cursor={{ fill: "rgba(15, 23, 42, 0.04)" }}
          content={<DistroTooltip />}
        />
        <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={96}>
          {data.map((d) => (
            <Cell key={d.label} fill={d.color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
