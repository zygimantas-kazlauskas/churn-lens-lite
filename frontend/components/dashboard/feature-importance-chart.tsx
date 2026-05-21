"use client";

import {
  Bar,
  BarChart,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { featureLabel, formatPercent } from "@/lib/format";
import type { FeatureImportance } from "@/lib/types";

interface Datum {
  name: string;
  importance: number;
  pct: string;
}

/** Props Recharts injects into a custom Tooltip `content` element. */
interface InjectedTooltip {
  active?: boolean;
  payload?: { payload: Datum }[];
}

function FiTooltip({ active, payload }: InjectedTooltip) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-popover-foreground">{d.name}</p>
      <p className="text-muted-foreground">{d.pct} of model importance</p>
    </div>
  );
}

/** Horizontal bar chart of cohort-level (global) feature importance. */
export function FeatureImportanceChart({
  featureImportance,
}: {
  featureImportance: FeatureImportance[];
}) {
  const data: Datum[] = [...featureImportance]
    .sort((a, b) => b.importance - a.importance)
    .map((f) => ({
      name: featureLabel(f.feature),
      importance: f.importance,
      pct: formatPercent(f.importance),
    }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 44, bottom: 4, left: 8 }}
      >
        <XAxis type="number" hide />
        <YAxis
          type="category"
          dataKey="name"
          width={112}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12, fill: "hsl(215.4 16.3% 46.9%)" }}
        />
        <Tooltip
          cursor={{ fill: "rgba(15, 23, 42, 0.04)" }}
          content={<FiTooltip />}
        />
        <Bar dataKey="importance" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={18}>
          <LabelList dataKey="pct" position="right" fill="#64748b" fontSize={11} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
