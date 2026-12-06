export interface ServiceIdentity {
  service: string;
  region: string;
}

export interface ObservationKey extends ServiceIdentity {
  date: string;
}

export interface Metadata {
  services: string[];
  dateRange: { min: string; max: string };
}

export interface Filters {
  service: string;
  from: string;
  to: string;
  search: string;
}

export interface Summary {
  observationCount: number;
  totalRequests: number;
  totalErrors: number;
  errorRate: number | null;
  totalCostUsd: number | null;
  costExcludedCount: number;
}

export interface ServiceDay extends ServiceIdentity {
  errorRate: number | null;
  p95Ms: number | null;
}

export interface DailyTrend {
  date: string;
  errorRate: number | null;
  services: ServiceDay[];
}

export type Trend = "deteriorating" | "stable" | "improving" | "insufficient";
export type Severity = "critical" | "warning";

export interface ServiceSummary extends ServiceIdentity, Summary {
  medianDailyP95Ms: number | null;
  latest: Pick<ObservationKey, "date"> &
    Pick<ServiceDay, "errorRate" | "p95Ms">;
  trend: Trend;
  severity: Severity | null;
}

export interface DateWindow {
  from: string;
  to: string;
}

export interface ComparisonWindow extends DateWindow {
  observations: number;
  errorRateDays: number;
  latencyDays: number;
  requests: number;
  errorRate: number | null;
  medianDailyP95Ms: number | null;
}

export interface ServiceInsight extends ServiceIdentity {
  severity: Severity;
  previous: ComparisonWindow;
  current: ComparisonWindow;
  signals: {
    metric: "errorRate" | "latency";
    previousValue: number;
    currentValue: number;
    percentageChange: number | null;
    percentagePointChange: number | null;
  }[];
}

export type QualityCode =
  | "invalid_record"
  | "normalized_identifier"
  | "out_of_order"
  | "exact_duplicate"
  | "conflicting_records"
  | "missing_observation"
  | "missing_latency"
  | "invalid_latency"
  | "invalid_cost";

export interface QualityIssue {
  code: QualityCode;
  observation: ObservationKey | null;
  sourceRows: number[];
  detail: string;
}

export interface DataQualityReport {
  inputRecords: number;
  usableRecords: number;
  invalidRecordsExcluded: number;
  exactDuplicatesRemoved: number;
  conflictingRecordsExcluded: number;
  missingLatencyValues: number;
  invalidLatencyValues: number;
  invalidCostValues: number;
  normalizedIdentifiers: number;
  missingServiceDays: number;
  issues: QualityIssue[];
}

export interface DashboardResponse {
  filters: Filters;
  summary: Summary;
  trends: DailyTrend[];
  services: ServiceSummary[];
  insights: ServiceInsight[];
  comparison: { previous: DateWindow; current: DateWindow } | null;
  dataQuality: DataQualityReport;
}

export function shiftDate(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().split("T")[0];
}
