import type { Summary } from "@service-pulse/contracts";
import {
  Activity,
  ChartNoAxesColumnIncreasing,
  CircleDollarSign,
} from "lucide-react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { count, currency, rate, shortCount } from "@/lib/format";

export function SummaryCards({ summary }: { summary: Summary }) {
  const metrics = [
    {
      label: "Error rate",
      icon: Activity,
      value: rate(summary.errorRate),
      detail:
        summary.errorRate === null
          ? "No request volume"
          : `${count(summary.totalErrors)} failed requests`,
    },
    {
      label: "Requests",
      icon: ChartNoAxesColumnIncreasing,
      value: shortCount(summary.totalRequests),
      title: `${count(summary.totalRequests)} requests`,
      detail: `${count(summary.observationCount)} service-day observations`,
    },
    {
      label: "Usage cost",
      icon: CircleDollarSign,
      value: currency(summary.totalCostUsd),
      detail: summary.costExcludedCount
        ? `${summary.costExcludedCount} cost ${summary.costExcludedCount === 1 ? "value" : "values"} excluded`
        : "Gross usage cost in USD",
    },
  ];
  return (
    <section className="metric-grid" aria-label="Selected period metrics">
      {metrics.map(({ label, icon: Icon, value, detail, title }) => (
        <Card key={label} className="metric-card">
          <CardHeader className="metric-top">
            <CardTitle className="metric-label">{label}</CardTitle>
            <span className="metric-icon">
              <Icon size={17} aria-hidden="true" />
            </span>
          </CardHeader>
          <p className="metric-value" title={title}>
            {value}
          </p>
          <p className="metric-detail">{detail}</p>
        </Card>
      ))}
    </section>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="dashboard-skeleton" role="status">
      <span className="sr-only">Loading service data…</span>
      <div className="metric-grid" aria-hidden="true">
        {["reliability", "traffic", "cost"].map((metric) => (
          <Card key={metric} className="metric-card">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-4 h-9 w-32" />
            <Skeleton className="mt-3 h-3 w-32" />
          </Card>
        ))}
      </div>
      <Skeleton className="mt-4 h-36" />
    </div>
  );
}
