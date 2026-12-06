import type { Summary } from "@service-pulse/contracts";
import type { UsageRecord } from "../../usage/types/usage.js";

export function errorRate(errors: number, requests: number): number | null {
  return requests > 0 ? (errors / requests) * 100 : null;
}

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const ordered = [...values].sort((a, b) => a - b);
  const middle = Math.floor(ordered.length / 2);
  return ordered.length % 2
    ? ordered[middle]
    : (ordered[middle - 1] + ordered[middle]) / 2;
}

export function summarize(records: UsageRecord[]): Summary {
  let requests = 0;
  let errors = 0;
  let cents = 0;
  let costExcludedCount = 0;
  for (const row of records) {
    requests += row.requests;
    errors += row.errors;
    if (row.costCents === null) costExcludedCount++;
    else cents += row.costCents;
  }
  return {
    observationCount: records.length,
    totalRequests: requests,
    totalErrors: errors,
    errorRate: errorRate(errors, requests),
    totalCostUsd: costExcludedCount < records.length ? cents / 100 : null,
    costExcludedCount,
  };
}
