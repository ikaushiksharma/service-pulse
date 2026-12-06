import { describe, expect, it } from "vitest";
import { parseFilters } from "../dto/dashboard-query.js";
import { buildDashboard } from "./build-dashboard.js";
import { errorRate, median } from "./metrics.js";
import { loadDataset } from "../../usage/usage-dataset.provider.js";

const dataset = loadDataset();
const dashboard = (query = {}) =>
  buildDashboard(dataset, parseFilters(query, dataset.metadata));

describe("dashboard analytics", () => {
  it("calculates weighted error rates and handles zero volume", () => {
    expect(errorRate(10 + 20, 1000 + 100)).toBeCloseTo(2.72727, 4);
    expect(errorRate(0, 0)).toBeNull();
    expect(median([225, 175, 250, 200])).toBe(212.5);
  });

  it("agrees with independently checked fixture totals", () => {
    const result = dashboard();
    expect(result.summary).toMatchObject({
      totalRequests: 44133921,
      totalErrors: 167073,
      totalCostUsd: 16616.27,
      costExcludedCount: 1,
    });
    expect(result.summary.errorRate).toBeCloseTo(0.3785592, 6);
    expect(result.trends.map(({ date }) => date)).toEqual(
      result.trends.map(({ date }) => date).toSorted(),
    );
    expect(result.services).toHaveLength(8);
  });

  it("combines normalized search, service and inclusive dates", () => {
    const result = dashboard({
      service: " AUTH-API ",
      search: "AP-SOUTH-1",
      from: "2026-10-14",
      to: "2026-10-16",
    });
    expect(result.summary.observationCount).toBe(3);
    expect(
      result.trends.map(({ services }) => services[0].p95Ms)[1],
    ).toBeNull();
    expect(result.services[0].medianDailyP95Ms).toBe(
      median(result.trends.flatMap(({ services }) => services[0].p95Ms ?? [])),
    );
    expect(result.services[0].trend).toBe("insufficient");
    expect(result.trends[0].date).toBe("2026-10-14");
    expect(result.trends[2].date).toBe("2026-10-16");
  });

  it("keeps quarantined days as chart gaps and returns explicit empty metrics", () => {
    const result = dashboard({
      service: "payments-api",
      from: "2026-10-18",
      to: "2026-10-20",
    });
    expect(result.trends[1]).toEqual({
      date: "2026-10-19",
      errorRate: null,
      services: [],
    });
    const empty = dashboard({ service: "search", search: "eu-west-1" });
    expect(empty.services).toEqual([]);
    expect(empty.trends).toEqual([]);
    expect(empty.insights).toEqual([]);
    expect(empty.summary).toMatchObject({
      observationCount: 0,
      errorRate: null,
      totalCostUsd: null,
    });
  });

  it("rejects invalid dates, inverted dates, unknown services and repeated filters", () => {
    for (const query of [
      { from: "yesterday" },
      { from: "2026-02-30" },
      { from: "2026-10-30", to: "2026-10-01" },
      { service: "unknown" },
      { search: ["search", "payments"] },
    ]) {
      expect(() => dashboard(query)).toThrow();
    }
  });
});
