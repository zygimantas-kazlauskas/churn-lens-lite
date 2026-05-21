import type { PredictionsData } from "./types";

/**
 * Fetches the precomputed predictions artifact served from
 * frontend/public/data/predictions.json.
 *
 * The app has no runtime backend — this static file is the only data source
 * (see docs/methodology.md). It is ~2.4 MB, so it is fetched once on the
 * client rather than bundled into the page.
 */
export async function loadPredictions(): Promise<PredictionsData> {
  const res = await fetch("/data/predictions.json");
  if (!res.ok) {
    throw new Error(`Failed to load predictions.json (HTTP ${res.status})`);
  }
  return (await res.json()) as PredictionsData;
}
