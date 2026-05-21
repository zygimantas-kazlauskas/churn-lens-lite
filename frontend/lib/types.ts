/**
 * TypeScript contract for predictions.json — the static artifact emitted by
 * ml/train.py (and ml/generate_mock.py). Keep in sync with ml/README.md.
 */

export type RiskBand = "low" | "medium" | "high";

/** Whether a feature pushes churn risk up or down for a given customer. */
export type Direction = "increases" | "decreases";

/** One of the top-3 SHAP drivers attached to a customer prediction. */
export interface TopFeature {
  feature: string;
  value: string | number;
  /** Absolute SHAP contribution — always positive; sign lives in `direction`. */
  impact: number;
  direction: Direction;
}

/** A single customer's scored prediction. */
export interface Prediction {
  customerID: string;
  churnProbability: number;
  riskBand: RiskBand;
  topFeatures: TopFeature[];
}

/** Cohort-level (global) feature importance, normalized to sum to 1. */
export interface FeatureImportance {
  feature: string;
  importance: number;
}

export interface PredictionsMeta {
  generatedAt: string;
  /** "mock" for synthetic data, "telco-customer-churn" for the real run. */
  source: string;
  model: string;
  nCustomers: number;
  metrics: { auc: number; accuracy: number };
  /** Inclusive band bounds, e.g. low: [0, 0.3]. */
  riskBands: Record<RiskBand, [number, number]>;
  note?: string;
}

/** Top-level shape of predictions.json. */
export interface PredictionsData {
  meta: PredictionsMeta;
  featureImportance: FeatureImportance[];
  predictions: Prediction[];
}
