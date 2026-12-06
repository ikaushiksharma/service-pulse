import { describe, expect, it } from "vitest";
import { loadDataset } from "../usage-dataset.provider.js";
import { normalizeUsage } from "./normalize-usage.js";

const base = {
  date: "2026-10-02",
  service: " pay ",
  region: "Region-1",
  requests: 100,
  errors: 2,
  p95_ms: null,
  cost_usd: -2.25,
};

describe("usage cleanup", () => {
  it("keeps observations in order and preserves other metrics when latency or cost is unavailable", () => {
    const dataset = normalizeUsage([
      base,
      { ...base, date: "2026-10-01", p95_ms: 25, cost_usd: 0 },
      base,
    ]);
    expect(dataset.records).toEqual([
      {
        date: "2026-10-01",
        service: "pay",
        region: "region-1",
        requests: 100,
        errors: 2,
        p95Ms: 25,
        costCents: 0,
      },
      {
        date: "2026-10-02",
        service: "pay",
        region: "region-1",
        requests: 100,
        errors: 2,
        p95Ms: null,
        costCents: null,
      },
    ]);
    expect(dataset.quality).toMatchObject({
      exactDuplicatesRemoved: 1,
      normalizedIdentifiers: 3,
      missingLatencyValues: 1,
      invalidCostValues: 1,
    });
    expect(
      dataset.quality.issues.some(({ code }) => code === "out_of_order"),
    ).toBe(true);
  });

  it("quarantines the full conflicting group after identity normalization", () => {
    const dataset = normalizeUsage([
      base,
      { ...base, service: "PAY", cost_usd: -3 },
      base,
      { ...base, date: "2026-10-01", errors: 101 },
    ]);
    expect(dataset.records).toEqual([]);
    expect(dataset.quality).toMatchObject({
      exactDuplicatesRemoved: 0,
      conflictingRecordsExcluded: 3,
      invalidRecordsExcluded: 1,
      missingServiceDays: 1,
    });
  });

  it("verifies the supplied 241 records and audit findings", () => {
    const dataset = loadDataset();
    expect(dataset.quality).toMatchObject({
      inputRecords: 241,
      usableRecords: 238,
      invalidRecordsExcluded: 0,
      exactDuplicatesRemoved: 1,
      conflictingRecordsExcluded: 2,
      missingLatencyValues: 2,
      invalidCostValues: 1,
      normalizedIdentifiers: 1,
      missingServiceDays: 2,
    });
    expect(
      dataset.quality.issues
        .filter(({ code }) => code === "missing_observation")
        .map(({ observation }) => observation),
    ).toEqual([
      { service: "payments-api", region: "ap-south-1", date: "2026-10-19" },
      { service: "web-gateway", region: "ap-south-1", date: "2026-10-19" },
    ]);
    expect(dataset.metadata.services).toHaveLength(8);
    expect(dataset.metadata.dateRange).toEqual({
      min: "2026-10-01",
      max: "2026-10-30",
    });
  });
});
