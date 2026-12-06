import { readFileSync } from "node:fs";
import {
  type DataQualityReport,
  type Metadata,
  type ObservationKey,
  type QualityIssue,
  type ServiceIdentity,
  shiftDate,
} from "@service-pulse/contracts";
import { z } from "zod";

export interface UsageRecord extends ObservationKey {
  requests: number;
  errors: number;
  p95Ms: number | null;
  costCents: number | null;
}

const identifier = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9._-]*$/);
const rawRow = z
  .object({
    date: z.iso.date(),
    service: identifier,
    region: identifier,
    requests: z.int().nonnegative(),
    errors: z.int().nonnegative(),
    p95_ms: z.unknown(),
    cost_usd: z.unknown(),
  })
  .refine(({ requests, errors }) => errors <= requests, {
    message: "Errors exceed requests",
    path: ["errors"],
  });

type RawRow = z.infer<typeof rawRow>;
interface SourceRow {
  value: RawRow;
  number: number;
}

export interface Dataset {
  metadata: Metadata;
  records: UsageRecord[];
  quality: DataQualityReport;
}

const metric = z.number().nonnegative();

export const serviceKey = ({ service, region }: ServiceIdentity) =>
  `${service}/${region}`;

function observationKey({
  date,
  service,
  region,
}: ObservationKey): ObservationKey {
  return { date, service, region };
}

function observationId(row: ObservationKey): string {
  return `${row.date}/${serviceKey(row)}`;
}

function sameMeasurements(left: RawRow, right: RawRow): boolean {
  return (
    left.requests === right.requests &&
    left.errors === right.errors &&
    left.p95_ms === right.p95_ms &&
    left.cost_usd === right.cost_usd
  );
}

export function normalizeUsage(input: unknown): Dataset {
  const rows = z.array(z.unknown()).parse(input);
  const issues: QualityIssue[] = [];
  const quality: DataQualityReport = {
    inputRecords: rows.length,
    usableRecords: 0,
    invalidRecordsExcluded: 0,
    exactDuplicatesRemoved: 0,
    conflictingRecordsExcluded: 0,
    missingLatencyValues: 0,
    invalidLatencyValues: 0,
    invalidCostValues: 0,
    normalizedIdentifiers: 0,
    missingServiceDays: 0,
    issues,
  };
  const groups = new Map<string, SourceRow[]>();
  const identities = new Map<string, ServiceIdentity>();
  let lastDate = "";
  let min = "";
  let max = "";

  for (const [index, row] of rows.entries()) {
    const number = index + 1;
    const result = rawRow.safeParse(row);
    if (!result.success) {
      quality.invalidRecordsExcluded++;
      issues.push({
        code: "invalid_record",
        observation: null,
        sourceRows: [number],
        detail: result.error.issues
          .map(({ path, message }) => `${path.join(".") || "Row"}: ${message}`)
          .join(". "),
      });
      continue;
    }
    const value = result.data;
    const observation = observationKey(value);
    const original = row as { service: string; region: string };
    if (
      original.service !== value.service ||
      original.region !== value.region
    ) {
      quality.normalizedIdentifiers++;
      issues.push({
        code: "normalized_identifier",
        observation,
        sourceRows: [number],
        detail: "Service or region identifier normalized.",
      });
    }
    if (lastDate && value.date < lastDate) {
      issues.push({
        code: "out_of_order",
        observation,
        sourceRows: [number],
        detail: `Source date precedes ${lastDate}. Observations were sorted.`,
      });
    }
    lastDate = value.date;
    if (!min || value.date < min) min = value.date;
    if (value.date > max) max = value.date;
    identities.set(serviceKey(value), {
      service: value.service,
      region: value.region,
    });
    const key = observationId(value);
    const group = groups.get(key) ?? [];
    group.push({ value, number });
    groups.set(key, group);
  }

  if (!min)
    throw new Error(
      "The dataset contains no valid service identities and dates.",
    );

  const records: UsageRecord[] = [];
  const usable = new Set<string>();
  for (const [key, group] of groups) {
    const [{ value, number }, ...duplicates] = group;
    const observation = observationKey(value);
    if (
      duplicates.some((candidate) => !sameMeasurements(value, candidate.value))
    ) {
      quality.conflictingRecordsExcluded += group.length;
      issues.push({
        code: "conflicting_records",
        observation,
        sourceRows: group.map((row) => row.number),
        detail:
          "Measurements disagree for the same service, region and day. All rows were quarantined.",
      });
      continue;
    }
    if (duplicates.length) {
      quality.exactDuplicatesRemoved += duplicates.length;
      issues.push({
        code: "exact_duplicate",
        observation,
        sourceRows: duplicates.map((row) => row.number),
        detail: "Identical measurements were counted once.",
      });
    }

    const latency = metric.safeParse(value.p95_ms);
    if (!latency.success) {
      const missing = value.p95_ms === null || value.p95_ms === undefined;
      if (missing) quality.missingLatencyValues++;
      else quality.invalidLatencyValues++;
      issues.push({
        code: missing ? "missing_latency" : "invalid_latency",
        observation,
        sourceRows: [number],
        detail: missing
          ? "No daily p95 was recorded."
          : "The daily p95 was invalid.",
      });
    }
    const cost = metric.safeParse(value.cost_usd);
    const cents = cost.success ? Math.round(cost.data * 100) : NaN;
    if (!Number.isSafeInteger(cents)) {
      quality.invalidCostValues++;
      issues.push({
        code: "invalid_cost",
        observation,
        sourceRows: [number],
        detail:
          typeof value.cost_usd === "number" && value.cost_usd < 0
            ? `Negative cost (${value.cost_usd.toFixed(2)} USD) excluded from gross usage cost.`
            : "Missing or invalid usage cost excluded from gross usage cost.",
      });
    }
    records.push({
      ...observation,
      requests: value.requests,
      errors: value.errors,
      p95Ms: latency.success ? latency.data : null,
      costCents: Number.isSafeInteger(cents) ? cents : null,
    });
    usable.add(key);
  }

  for (const identity of identities.values()) {
    for (let date = min; date <= max; date = shiftDate(date, 1)) {
      const observation = { ...identity, date };
      if (!usable.has(observationId(observation))) {
        quality.missingServiceDays++;
        issues.push({
          code: "missing_observation",
          observation,
          sourceRows: [],
          detail:
            "No usable observation for this service and region on this day.",
        });
      }
      if (date === max) break;
    }
  }

  records.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      serviceKey(a).localeCompare(serviceKey(b)),
  );
  issues.sort((a, b) =>
    (a.observation?.date ?? "").localeCompare(b.observation?.date ?? ""),
  );
  quality.usableRecords = records.length;
  return {
    records,
    quality,
    metadata: {
      services: [
        ...new Set([...identities.values()].map(({ service }) => service)),
      ].sort(),
      dateRange: { min, max },
    },
  };
}

// Both src/ and dist/ sit at the same depth in the API workspace.
export function loadDataset(): Dataset {
  const source = new URL("../../../data/service-usage.json", import.meta.url);
  return normalizeUsage(JSON.parse(readFileSync(source, "utf8")));
}
