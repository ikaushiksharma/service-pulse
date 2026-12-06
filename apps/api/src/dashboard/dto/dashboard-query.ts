import type { Filters, Metadata } from "@service-pulse/contracts";
import { SEARCH_MAX_LENGTH } from "@service-pulse/contracts/utils/filters";
import { z } from "zod";

const querySchema = z.strictObject({
  service: z.string().trim().toLowerCase().optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  search: z.string().trim().max(SEARCH_MAX_LENGTH).toLowerCase().optional(),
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
