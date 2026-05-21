import type { Prediction } from "./types";
import { featureLabel } from "./format";

/** Serializes predictions to CSV text for download. */
export function predictionsToCsv(rows: Prediction[]): string {
  const header = [
    "customerID",
    "churnProbability",
    "riskBand",
    "topDriver1",
    "topDriver2",
    "topDriver3",
  ];
  const escape = (v: string) =>
    /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;

  const lines = [header.join(",")];
  for (const r of rows) {
    const drivers = r.topFeatures.map(
      (f) => `${featureLabel(f.feature)} (${f.direction})`
    );
    lines.push(
      [
        r.customerID,
        r.churnProbability.toString(),
        r.riskBand,
        drivers[0] ?? "",
        drivers[1] ?? "",
        drivers[2] ?? "",
      ]
        .map(escape)
        .join(",")
    );
  }
  return lines.join("\n");
}

/** Triggers a browser download of CSV text. */
export function downloadCsv(filename: string, csvText: string): void {
  const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
