import type { DashboardResponse, Filters } from "@service-pulse/contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { dashboardQuery } from "@/lib/dashboard-queries";
import { SEARCH_DEBOUNCE_MS } from "@/utils/dashboard-filters";
import { useDebouncedValue } from "./useDebouncedValue";

const SKELETON_DELAY_MS = 160;

export function useDashboardResults(filters: Filters) {
  const invalid =
    filters.from > filters.to
      ? "Start date must be on or before end date."
      : null;
  const normalizedSearch = filters.search.trim().toLowerCase();
  const search = useDebouncedValue(normalizedSearch, SEARCH_DEBOUNCE_MS);
  const searchPending = search !== normalizedSearch;
  const query = useQuery({
    ...dashboardQuery({ ...filters, search }),
    enabled: !invalid && !searchPending,
  });
  const [lastResult, setLastResult] = useState<DashboardResponse>();
  if (query.data && !query.isPlaceholderData && query.data !== lastResult) {
    setLastResult(query.data);
  }

  const data =
    invalid || searchPending ? lastResult : (query.data ?? lastResult);
  const isUpdating =
    !invalid && (query.isFetching || query.isPlaceholderData || searchPending);
  const showSkeleton =
    useDebouncedValue(isUpdating, SKELETON_DELAY_MS) && isUpdating;
  const error =
    !invalid && !searchPending && !query.isFetching ? query.error : null;

  return {
    data,
    invalid,
    isUpdating,
    showSkeleton,
    error,
    refetch: query.refetch,
  };
}
