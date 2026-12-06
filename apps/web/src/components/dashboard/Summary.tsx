import type { Summary } from "@service-pulse/contracts";
import {
  Activity,
  ChartNoAxesColumnIncreasing,
  CircleDollarSign,
} from "lucide-react";
import { memo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { count, currency, rate, shortCount } from "@/utils/format";

const tiles = [
  { label: "Error rate", icon: Activity },
  { label: "Requests", icon: ChartNoAxesColumnIncreasing },
  { label: "Usage cost", icon: CircleDollarSign },
] as const;

export const SummaryCards = memo(function SummaryCards({
  summary,
  loading = false,
}: {
  summary?: Summary;
  loading?: boolean;
}) {
  const values = summary
    ? [
        {
          value: rate(summary.errorRate),
          detail:
            summary.errorRate === null
              ? "No request volume"
              : `${count(summary.totalErrors)} failed requests`,
        },
        {
          value: summary.observationCount
            ? shortCount(summary.totalRequests)
            : "—",
          title: `${count(summary.totalRequests)} requests`,
          detail: `${count(summary.observationCount)} service-day observations`,
        },
        {
          value: currency(summary.totalCostUsd),
          detail: summary.costExcludedCount
            ? `${summary.costExcludedCount} cost ${summary.costExcludedCount === 1 ? "value" : "values"} excluded`
            : "Gross usage cost in USD",
        },
      ]
    : undefined;

  return (
    <dl className="metric-grid" aria-label="Selected period metrics">
      {tiles.map(({ label, icon: Icon }, index) => {
        const metric = values?.[index];
        return (
          <div key={label} className="metric-card">
            <dt className="metric-top">
              <span className="metric-icon">
                <Icon size={16} aria-hidden="true" />
              </span>
              {label}
            </dt>
            <dd
              className="metric-value"
              title={metric?.title}
              data-loading={loading || !metric}
            >
              <span>{metric?.value ?? "—"}</span>
              {loading || !metric ? (
                <Skeleton className="metric-placeholder" aria-hidden="true" />
              ) : null}
            </dd>
            <dd className="metric-detail">
              {metric?.detail ?? <Skeleton className="h-3 w-28" />}
            </dd>
          </div>
        );
      })}
    </dl>
  );
});

export function ChartSkeleton() {
  return (
    <div className="charts-grid dashboard-section" aria-hidden="true">
      <Skeleton className="h-72 rounded-xl" />
      <Skeleton className="h-72 rounded-xl" />
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="dashboard-skeleton" role="status">
      <span className="sr-only">Loading service data…</span>
      <div aria-hidden="true">
        <SummaryCards loading />
        <Skeleton className="mt-6 h-32 rounded-xl" />
        <ChartSkeleton />
      </div>
    </div>
  );
}
