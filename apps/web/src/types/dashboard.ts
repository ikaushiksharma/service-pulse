import type { Filters } from "@service-pulse/contracts";

export type UpdateFilters = (changes: Partial<Filters>) => void;

export type ServiceSortKey =
  | "totalRequests"
  | "totalErrors"
  | "errorRate"
  | "medianDailyP95Ms"
  | "totalCostUsd";

export interface ServiceSort {
  key: ServiceSortKey;
  direction: "ascending" | "descending";
}

export interface TrendSeries {
  name: string;
  key: string;
  color: string;
  dashed?: boolean;
}

export interface TrendPoint {
  date: string;
  values: Record<string, number | null>;
}
