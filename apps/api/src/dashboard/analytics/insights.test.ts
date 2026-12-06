import { shiftDate } from "@service-pulse/contracts/utils/date";
import { describe, expect, it } from "vitest";
import { parseFilters } from "../dto/dashboard-query.js";
import { buildDashboard } from "./build-dashboard.js";
import { compareService, comparisonDates } from "./insights.js";
import type { UsageRecord } from "../../usage/types/usage.js";
import { loadDataset } from "../../usage/usage-dataset.provider.js";

const previous = { from: "2026-10-17", to: "2026-10-23" };
const current = { from: "2026-10-24", to: "2026-10-30" };
const windows = { previous, current };

function observations(
  before: number,
  after: number,
  previousLatency: number,
  currentLatency: number,
  latestCount = 7,
): UsageRecord[] {
  const makeRow = (
    date: string,
    errors: number,
    p95Ms: number,
  ): UsageRecord => ({
    date,
    service: "test",
    region: "region-1",
    requests: 1000,
    errors,
    p95Ms,
    costCents: null,
  });
  return [
    ...Array.from({ length: 7 }, (_, day) =>
      makeRow(shiftDate(previous.from, day), before, previousLatency),
    ),
    ...Array.from({ length: latestCount }, (_, day) =>
      makeRow(shiftDate(current.from, day), after, currentLatency),
    ),
  ];
}

describe("deterioration detection", () => {
  it("identifies search dynamically and agrees across date presets", () => {
    const dataset = loadDataset();
    const all = buildDashboard(dataset, parseFilters({}, dataset.metadata));
    const week = buildDashboard(
      dataset,
      parseFilters({ from: "2026-10-24" }, dataset.metadata),
    );
    expect(all.insights).toHaveLength(1);
    expect(week.insights).toEqual(all.insights);
    expect(all.insights[0]).toMatchObject({
      service: "search",
      severity: "critical",
      previous: { medianDailyP95Ms: 264, observations: 7, requests: 1605568 },
      current: { medianDailyP95Ms: 1102, observations: 7, requests: 1564182 },
    });
    expect(all.insights[0].previous.errorRate).toBeCloseTo(0.84051, 5);
    expect(all.insights[0].current.errorRate).toBeCloseTo(2.69508, 5);
    expect(
      all.services.find(({ service }) => service === "search")?.latest,
    ).toMatchObject({ date: "2026-10-30", p95Ms: 1389 });
  });

  it("accepts the exact thresholds and finds stable and improving services", () => {
    expect(
      compareService(observations(4, 6, 200, 260), windows).insight?.severity,
    ).toBe("critical");
    expect(compareService(observations(1, 2, 100, 125), windows)).toEqual({
      trend: "stable",
      insight: null,
    });
    expect(compareService(observations(10, 4, 200, 130), windows).trend).toBe(
      "improving",
    );
  });

  it("uses absolute change for zero error baselines", () => {
    expect(
      compareService(observations(0, 2, 100, 100), windows).insight?.signals,
    ).toEqual([
      {
        metric: "errorRate",
        previousValue: 0,
        currentValue: 0.2,
        percentageChange: null,
        percentagePointChange: 0.2,
      },
    ]);
  });

  it("enforces coverage independently for each measurement", () => {
    expect(
      compareService(observations(1, 30, 100, 300, 4), windows).trend,
    ).toBe("insufficient");
    const rows = observations(1, 30, 100, 300, 5);
    rows[11].p95Ms = null;
    expect(compareService(rows, windows).insight?.severity).toBe("warning");
    expect(
      compareService(rows, windows).insight?.signals.map(
        ({ metric }) => metric,
      ),
    ).toEqual(["errorRate"]);
  });

  it("requires the current seven calendar days to fit the selection", () => {
    expect(
      comparisonDates(
        { service: "", search: "", from: "2026-10-25", to: "2026-10-30" },
        {
          min: "2026-10-01",
          max: "2026-10-30",
        },
      ),
    ).toBeNull();
  });
});
