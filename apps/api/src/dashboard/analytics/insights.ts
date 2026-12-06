import type {
  ComparisonWindow,
  DateWindow,
  Filters,
  ServiceInsight,
  Trend,
} from "@service-pulse/contracts";
import { shiftDate } from "@service-pulse/contracts/utils/date";
import { errorRate, median } from "./metrics.js";
import type { UsageRecord } from "../../usage/types/usage.js";

const WINDOW_DAYS = 7;
const MIN_OBSERVATIONS = 5;
const ERROR_CHANGE_RELATIVE = 50;
const ERROR_CHANGE_POINTS = 0.2;
const LATENCY_CHANGE_RELATIVE = 30;
const THRESHOLD_EPSILON = 1e-10;

export function comparisonDates(
  { from, to }: Filters,
  { min, max }: { min: string; max: string },
) {
  const end = to < max ? to : max;
  const start = shiftDate(end, 1 - WINDOW_DAYS);
  if (start < from || start < min) return null;
  return {
    current: { from: start, to: end },
    previous: {
      from: shiftDate(start, -WINDOW_DAYS),
      to: shiftDate(start, -1),
    },
  };
}

export function windowStats(
  records: UsageRecord[],
  window: DateWindow,
): ComparisonWindow {
  const days = records.filter(
    (row) => row.date >= window.from && row.date <= window.to,
  );
  const latency = days.flatMap(({ p95Ms }) => (p95Ms === null ? [] : [p95Ms]));
  const requests = days.reduce((total, row) => total + row.requests, 0);
  const errors = days.reduce((total, row) => total + row.errors, 0);
  return {
    ...window,
    requests,
    observations: days.length,
    errorRateDays: days.filter((row) => row.requests > 0).length,
    latencyDays: latency.length,
    errorRate: errorRate(errors, requests),
    medianDailyP95Ms: median(latency),
  };
}

type Signal = ServiceInsight["signals"][number];

function metricsCompared(
  previous: ComparisonWindow,
  current: ComparisonWindow,
): Signal[] {
  const measurements = [
    {
      metric: "errorRate",
      before: previous.errorRate,
      after: current.errorRate,
      beforeDays: previous.errorRateDays,
      afterDays: current.errorRateDays,
    },
    {
      metric: "latency",
      before: previous.medianDailyP95Ms,
      after: current.medianDailyP95Ms,
      beforeDays: previous.latencyDays,
      afterDays: current.latencyDays,
    },
  ] as const;
  return measurements.flatMap(
    ({ metric, before, after, beforeDays, afterDays }) => {
      if (
        before === null ||
        after === null ||
        Math.min(beforeDays, afterDays) < MIN_OBSERVATIONS
      )
        return [];
      return [
        {
          metric,
          previousValue: before,
          currentValue: after,
          percentageChange:
            before === 0 ? null : ((after - before) / before) * 100,
          percentagePointChange: metric === "errorRate" ? after - before : null,
        },
      ];
    },
  );
}

function passesThreshold(signal: Signal, direction: 1 | -1): boolean {
  const { percentageChange: relative, percentagePointChange: points } = signal;
  const meets = (change: number, threshold: number) =>
    direction * change + THRESHOLD_EPSILON >= threshold;
  if (signal.metric === "latency")
    return relative !== null && meets(relative, LATENCY_CHANGE_RELATIVE);
  return (
    points !== null &&
    meets(points, ERROR_CHANGE_POINTS) &&
    (relative === null || meets(relative, ERROR_CHANGE_RELATIVE))
  );
}

export function compareService(
  records: UsageRecord[],
  windows: ReturnType<typeof comparisonDates>,
): { trend: Trend; insight: ServiceInsight | null } {
  if (!windows || !records.length)
    return { trend: "insufficient", insight: null };
  const previous = windowStats(records, windows.previous);
  const current = windowStats(records, windows.current);
  const metrics = metricsCompared(previous, current);
  const signals = metrics.filter((signal) => passesThreshold(signal, 1));
  if (signals.length) {
    const [{ service, region }] = records;
    return {
      trend: "deteriorating",
      insight: {
        service,
        region,
        severity: signals.length === 2 ? "critical" : "warning",
        previous,
        current,
        signals,
      },
    };
  }
  if (metrics.length < 2) return { trend: "insufficient", insight: null };
  return {
    trend: metrics.some((signal) => passesThreshold(signal, -1))
      ? "improving"
      : "stable",
    insight: null,
  };
}

export function comparePriority(a: ServiceInsight, b: ServiceInsight): number {
  const errorIncrease = (insight: ServiceInsight) =>
    insight.signals.find(({ metric }) => metric === "errorRate")
      ?.percentagePointChange ?? 0;
  const latencyIncrease = (insight: ServiceInsight) =>
    insight.signals.find(({ metric }) => metric === "latency")
      ?.percentageChange ?? 0;
  return (
    Number(b.severity === "critical") - Number(a.severity === "critical") ||
    errorIncrease(b) - errorIncrease(a) ||
    latencyIncrease(b) - latencyIncrease(a) ||
    a.service.localeCompare(b.service) ||
    a.region.localeCompare(b.region)
  );
}
