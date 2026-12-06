import type {
  DashboardResponse,
  Filters,
  Metadata,
} from "@service-pulse/contracts";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";

async function fetchApi<T>(url: string, signal: AbortSignal): Promise<T> {
  const origin = import.meta.env.VITE_API_ORIGIN?.trim().replace(/\/+$/, "") ?? "";
  const response = await fetch(`${origin}${url}`, { signal });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(
      response.status === 400 && typeof body?.message === "string"
        ? body.message
        : "Unable to load service data.",
    );
  }
  return response.json() as Promise<T>;
}

export const metadataQuery = queryOptions({
  queryKey: ["metadata"],
  queryFn: ({ signal }) => fetchApi<Metadata>("/api/metadata", signal),
});

export function dashboardQuery(filters: Filters) {
  return queryOptions({
    queryKey: ["dashboard", filters],
    queryFn: ({ signal }) => {
      const params = new URLSearchParams({ ...filters });
      return fetchApi<DashboardResponse>(`/api/dashboard?${params}`, signal);
    },
    placeholderData: keepPreviousData,
  });
}
