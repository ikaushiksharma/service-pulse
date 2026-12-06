import type { Filters, Metadata } from "@service-pulse/contracts";
import { shiftDate } from "@service-pulse/contracts/utils/date";
import { SEARCH_MAX_LENGTH } from "@service-pulse/contracts/utils/filters";

export const DATE_PRESETS = [7, 14, 30] as const;
export const DEFAULT_PRESET = 30;
export const SEARCH_DEBOUNCE_MS = 220;
export const SERVICE_FILTER_ID = "service-filter";

const filterKeys = [
  "service",
  "from",
  "to",
  "search",
] as const satisfies readonly (keyof Filters)[];
const isoDate = /^\d{4}-\d{2}-\d{2}$/;

function validDate(value: string | null): value is string {
  if (!value || !isoDate.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

export function presetStart({ dateRange }: Metadata, days: number) {
  const start = shiftDate(dateRange.max, 1 - days);
  return start > dateRange.min ? start : dateRange.min;
}

export function defaultFilters(metadata: Metadata): Filters {
  return {
    service: "",
    from: presetStart(metadata, DEFAULT_PRESET),
    to: metadata.dateRange.max,
    search: "",
  };
}

export function parseFilterSearch(search: string, metadata: Metadata): Filters {
  const defaults = defaultFilters(metadata);
  const params = new URLSearchParams(search);
  const service = params.get("service")?.trim().toLowerCase();
  const from = params.get("from");
  const to = params.get("to");
  return {
    service:
      service && metadata.services.includes(service)
        ? service
        : defaults.service,
    from: validDate(from) ? from : defaults.from,
    to: validDate(to) ? to : defaults.to,
    search:
      params.get("search")?.slice(0, SEARCH_MAX_LENGTH) ?? defaults.search,
  };
}

export function writeFilterSearch(
  url: URL,
  filters: Filters,
  metadata: Metadata,
) {
  const defaults = defaultFilters(metadata);
  for (const key of filterKeys) {
    const value = filters[key];
    if (value === defaults[key]) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
}
