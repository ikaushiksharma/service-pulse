import {
  type DailyTrend,
  type DashboardResponse,
  type Filters,
  type Metadata,
  type ServiceInsight,
  type ServiceSummary,
  shiftDate,
} from "@service-pulse/contracts";
import { z } from "zod";
import {
  comparePriority,
  compareService,
  comparisonDates,
} from "./insights.js";
import { errorRate, median, summarize } from "./metrics.js";
import { type Dataset, type UsageRecord, serviceKey } from "./usage.js";

const querySchema = z.strictObject({
  service: z.string().trim().toLowerCase().optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  search: z.string().trim().max(100).toLowerCase().optional(),
});

export class InvalidFilters extends Error {}

export function parseFilters(query: unknown, metadata: Metadata): Filters {
  const parsed = querySchema.safeParse(query);
  if (!parsed.success) {
    throw new InvalidFilters(
      "Use valid dates (YYYY-MM-DD) and a single value per filter.",
    );
  }
  const {
    service = "",
    search = "",
    from = metadata.dateRange.min,
    to = metadata.dateRange.max,
  } = parsed.data;
  if (service && !metadata.services.includes(service))
    throw new InvalidFilters("Unknown service.");
  if (from > to)
    throw new InvalidFilters("Start date must be on or before end date.");
  return { service, search, from, to };
}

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
  const history = Map.groupBy(scoped, serviceKey);
  const services: ServiceSummary[] = [];
  const insights: ServiceInsight[] = [];

  for (const [key, records] of Map.groupBy(selected, serviceKey)) {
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
  const byDate = Map.groupBy(records, (row) => row.date);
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
