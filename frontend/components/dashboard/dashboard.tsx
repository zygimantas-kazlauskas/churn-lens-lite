"use client";

import { useEffect, useState } from "react";
import { Database, LoaderCircle, TriangleAlert } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CustomerTable } from "./customer-table";
import { FeatureImportanceChart } from "./feature-importance-chart";
import { KpiCards } from "./kpi-cards";
import { RiskDistributionChart } from "./risk-distribution-chart";
import { SegmentCards } from "./segment-cards";
import { loadPredictions } from "@/lib/data";
import type { PredictionsData } from "@/lib/types";

/**
 * Root dashboard. Fetches the static predictions artifact on the client
 * (there is no runtime backend) and lays out every Phase E section.
 */
export function Dashboard() {
  const [data, setData] = useState<PredictionsData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadPredictions()
      .then((d) => {
        if (active) setData(d);
      })
      .catch((e: unknown) => {
        if (active) setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 p-6">
        <div className="max-w-md rounded-lg border bg-card p-6 text-center">
          <TriangleAlert className="mx-auto h-8 w-8 text-red-500" />
          <h2 className="mt-3 font-semibold">Could not load predictions</h2>
          <p className="mt-1 text-sm text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 text-muted-foreground">
        <LoaderCircle className="h-5 w-5 animate-spin" />
        <span className="ml-2 text-sm">Loading predictions…</span>
      </div>
    );
  }

  const { meta } = data;
  const generated = new Date(meta.generatedAt).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="min-h-screen bg-muted/30">
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="border-b pb-6">
          <h1 className="text-2xl font-semibold tracking-tight">
            Churn Lens Lite
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Per-customer churn predictions with traffic-light risk bands and
            SHAP-based churn drivers.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-md border bg-card px-2 py-1 text-muted-foreground">
              {meta.model}
            </span>
            <span className="rounded-md border bg-card px-2 py-1 text-muted-foreground">
              Generated {generated}
            </span>
            {meta.source === "mock" && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-amber-700">
                <Database className="h-3 w-3" />
                Synthetic demo data
              </span>
            )}
          </div>
        </header>

        <div className="mt-8 space-y-8">
          <KpiCards data={data} />

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Risk distribution</CardTitle>
                <CardDescription>
                  Customers per traffic-light risk band.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RiskDistributionChart predictions={data.predictions} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Global feature importance
                </CardTitle>
                <CardDescription>
                  What drives churn across the whole customer base.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <FeatureImportanceChart
                  featureImportance={data.featureImportance}
                />
              </CardContent>
            </Card>
          </div>

          <section>
            <h2 className="text-lg font-semibold tracking-tight">
              Retention segments
            </h2>
            <p className="mb-4 mt-1 text-sm text-muted-foreground">
              Recommended action for each risk band.
            </p>
            <SegmentCards predictions={data.predictions} />
          </section>

          <section>
            <h2 className="text-lg font-semibold tracking-tight">
              Customer predictions
            </h2>
            <p className="mb-4 mt-1 text-sm text-muted-foreground">
              Sorted by churn probability — highest risk first.
            </p>
            <CustomerTable predictions={data.predictions} />
          </section>
        </div>

        <footer className="mt-10 border-t pt-6 text-xs text-muted-foreground">
          {meta.note ?? "Churn Lens Lite — analytics demo."}
        </footer>
      </main>
    </div>
  );
}
