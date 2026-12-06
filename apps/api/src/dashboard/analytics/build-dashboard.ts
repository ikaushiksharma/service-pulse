import type {
  DailyTrend,
  DashboardResponse,
  Filters,
  ServiceInsight,
  ServiceSummary,
} from "@service-pulse/contracts";
import { shiftDate } from "@service-pulse/contracts/utils/date";
import { serviceKey } from "@service-pulse/contracts/utils/service-key";
import {
  comparePriority,
  compareService,
  comparisonDates,
} from "./insights.js";
import { errorRate, median, summarize } from "./metrics.js";
import type { Dataset, UsageRecord } from "../../usage/types/usage.js";

export function buildDashboard(
  dataset: Dataset,
  filters: Filters,
): DashboardResponse {
  const { from, to, service, search } = filters;
  const scoped = dataset.records.filter(
    (row) =>
      (!service || row.service === service) &&
      (row.service.includes(search) || row.region.includes(search)),
  );
  const selected = scoped.filter((row) => row.date >= from && row.date <= to);
  const comparison = comparisonDates(filters, dataset.metadata.dateRange);
  const history = groupRecords(scoped, serviceKey);
  const services: ServiceSummary[] = [];
  const insights: ServiceInsight[] = [];

  for (const [key, records] of groupRecords(selected, serviceKey)) {
    const latestRecord = records[records.length - 1];
    const { trend, insight } = compareService(
      history.get(key) ?? [],
      comparison,
    );
    if (insight) insights.push(insight);
    services.push({
      service: latestRecord.service,
      region: latestRecord.region,
      ...summarize(records),
      medianDailyP95Ms: median(
        records.flatMap(({ p95Ms }) => (p95Ms === null ? [] : [p95Ms])),
      ),
      latest: {
        date: latestRecord.date,
        errorRate: errorRate(latestRecord.errors, latestRecord.requests),
        p95Ms: latestRecord.p95Ms,
      },
      trend,
      severity: insight?.severity ?? null,
    });
  }

  const start =
    from > dataset.metadata.dateRange.min
      ? from
      : dataset.metadata.dateRange.min;
  const end =
    to < dataset.metadata.dateRange.max ? to : dataset.metadata.dateRange.max;
  return {
    filters,
    summary: summarize(selected),
    trends: selected.length ? dailyTrends(selected, start, end) : [],
    services,
    comparison,
    insights: insights.sort(comparePriority),
    dataQuality: dataset.quality,
  };
}

function dailyTrends(
  records: UsageRecord[],
  from: string,
  to: string,
): DailyTrend[] {
  const byDate = groupRecords(records, (row) => row.date);
  const trends: DailyTrend[] = [];
  for (let date = from; date <= to; date = shiftDate(date, 1)) {
    const rows = byDate.get(date) ?? [];
    trends.push({
      date,
      errorRate: summarize(rows).errorRate,
      services: rows.map((row) => ({
        service: row.service,
        region: row.region,
        errorRate: errorRate(row.errors, row.requests),
        p95Ms: row.p95Ms,
      })),
    });
    if (date === to) break;
  }
  return trends;
}

function groupRecords(
  records: UsageRecord[],
  keyFor: (record: UsageRecord) => string,
): Map<string, UsageRecord[]> {
  const groups = new Map<string, UsageRecord[]>();
  for (const record of records) {
    const key = keyFor(record);
    const group = groups.get(key);
    if (group) group.push(record);
    else groups.set(key, [record]);
  }
  return groups;
}
