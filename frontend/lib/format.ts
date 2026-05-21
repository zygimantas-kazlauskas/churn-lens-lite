/** Display helpers for predictions.json values. */

/** Human-readable labels for the Telco feature names used in predictions.json. */
const FEATURE_LABELS: Record<string, string> = {
  Contract: "Contract",
  InternetService: "Internet",
  tenure: "Tenure",
  PaymentMethod: "Payment",
  TechSupport: "Tech Support",
  OnlineSecurity: "Online Security",
  MonthlyCharges: "Monthly Charges",
  TotalCharges: "Total Charges",
};

/** Maps a raw feature key to a friendly label, falling back to the key. */
export function featureLabel(feature: string): string {
  return FEATURE_LABELS[feature] ?? feature;
}

/** Formats a 0–1 fraction as a percentage string. */
export function formatPercent(value: number, digits = 0): string {
  return `${(value * 100).toFixed(digits)}%`;
}

/** Renders a raw feature value for display (numbers may arrive as floats). */
export function formatFeatureValue(value: string | number): string {
  if (typeof value === "number") {
    return Number.isInteger(value) ? String(value) : value.toFixed(2);
  }
  return value;
}
