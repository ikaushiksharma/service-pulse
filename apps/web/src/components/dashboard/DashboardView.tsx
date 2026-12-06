import type { DashboardResponse, Metadata } from "@service-pulse/contracts";
import { Inbox } from "lucide-react";
import { lazy, memo, Suspense, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useDashboardFilters } from "@/hooks/useDashboardFilters";
import { useDashboardResults } from "@/hooks/useDashboardResults";
import { defaultFilters, SERVICE_FILTER_ID } from "@/utils/dashboard-filters";
import { rangeLabel } from "@/utils/format";
import { DataQuality } from "./DataQuality";
import { DashboardFilters } from "./Filters";
import { Insights } from "./Insights";
import { RequestError } from "./RequestError";
import { ServiceTable } from "./ServiceTable";
import { ChartSkeleton, DashboardSkeleton, SummaryCards } from "./Summary";

const loadTrendCharts = () => import("./Trends");
const TrendCharts = lazy(loadTrendCharts);

export function DashboardView({ metadata }: { metadata: Metadata }) {
  const { filters, setFilters } = useDashboardFilters(metadata);
  const { data, invalid, isUpdating, showSkeleton, error, refetch } =
    useDashboardResults(filters);

  useEffect(() => {
    // Fetch the chart chunk alongside dashboard data.
    void loadTrendCharts().catch(() => undefined);
  }, []);

  const reset = useCallback(() => {
    setFilters(defaultFilters(metadata));
    document.getElementById(SERVICE_FILTER_ID)?.focus({ preventScroll: true });
  }, [metadata, setFilters]);
  const investigate = useCallback(
    (service: string) => {
      setFilters({ service });
      document.getElementById(SERVICE_FILTER_ID)?.focus();
    },
    [setFilters],
  );

  return (
    <>
      <DashboardFilters
        filters={filters}
        metadata={metadata}
        invalid={invalid}
        onChange={setFilters}
        onReset={reset}
      />
      {data ? (
        <>
          <div className="results-heading">
            <div>
              <h2>Summary</h2>
              <span className="results-range">
                {data.filters.service ||
                  (data.filters.search
                    ? `Matches for “${data.filters.search}”`
                    : "All services")}{" "}
                <span aria-hidden="true">/</span>{" "}
                {rangeLabel(data.filters.from, data.filters.to)}
              </span>
            </div>
            <span className="update-status" role="status">
              {isUpdating
                ? "Updating results…"
                : invalid || error
                  ? "Showing previous results"
                  : ""}
            </span>
          </div>
          {error ? (
            <RequestError
              message={error.message}
              retry={() => void refetch()}
            />
          ) : null}
          <div aria-busy={isUpdating}>
            <SummaryCards summary={data.summary} loading={showSkeleton} />
            <DashboardDetails
              data={data}
              onInvestigate={investigate}
              onReset={reset}
            />
          </div>
        </>
      ) : invalid ? null : error ? (
        <RequestError message={error.message} retry={() => void refetch()} />
      ) : (
        <DashboardSkeleton />
      )}
    </>
  );
}

const DashboardDetails = memo(function DashboardDetails({
  data,
  onInvestigate,
  onReset,
}: {
  data: DashboardResponse;
  onInvestigate: (service: string) => void;
  onReset: () => void;
}) {
  const hasResults = data.services.length > 0;
  return (
    <>
      {hasResults ? (
        <Insights data={data} onInvestigate={onInvestigate} />
      ) : (
        <div className="feedback-panel" role="status">
          <Inbox aria-hidden="true" size={22} />
          <div>
            <h2>No matching observations</h2>
            <p>Change the service, search or date range to see more data.</p>
          </div>
          <Button variant="outline" onClick={onReset}>
            Reset filters
          </Button>
        </div>
      )}
      <Suspense fallback={<ChartSkeleton />}>
        <TrendCharts data={data} />
      </Suspense>
      <ServiceTable services={data.services} onInvestigate={onInvestigate} />
      <DataQuality quality={data.dataQuality} />
    </>
  );
});
