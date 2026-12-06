import type {
  DashboardResponse,
  Filters,
  Metadata,
} from "@service-pulse/contracts";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  CalendarDays,
  CircleAlert,
  Database,
  Inbox,
  RotateCcw,
} from "lucide-react";
import { lazy, memo, Suspense, useCallback, useEffect, useState } from "react";
import { DataQuality } from "@/components/dashboard/DataQuality";
import {
  DashboardFilters,
  presetStart,
  serviceSelectId,
} from "@/components/dashboard/Filters";
import { Insights } from "@/components/dashboard/Insights";
import { ServiceTable } from "@/components/dashboard/ServiceTable";
import {
  ChartSkeleton,
  DashboardSkeleton,
  SummaryCards,
} from "@/components/dashboard/Summary";
import { ThemeToggle } from "@/components/dashboard/ThemeToggle";
import { Button } from "@/components/ui/button";
import { rangeLabel } from "@/lib/format";
import { dashboardQuery, metadataQuery } from "@/lib/queries";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

const loadTrendCharts = () => import("@/components/dashboard/Trends");
const TrendCharts = lazy(loadTrendCharts);

export function DashboardPage() {
  const { data: metadata, error, refetch } = useQuery(metadataQuery);
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to dashboard
      </a>
      <header className="topbar">
        <div className="shell topbar-inner">
          <div className="brand">
            <span>
              <Activity aria-hidden="true" size={21} />
            </span>
            Service Pulse
          </div>
          <div className="topbar-actions">
            <span className="dataset-indicator">
              <Database aria-hidden="true" size={14} />
              Historical dataset
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="shell dashboard" id="main" tabIndex={-1}>
        <div className="page-heading">
          <h1>Operations overview</h1>
          {metadata ? (
            <div className="dataset-range">
              <CalendarDays aria-hidden="true" size={17} />
              <div>
                <strong>
                  {rangeLabel(metadata.dateRange.min, metadata.dateRange.max)}
                </strong>
                <span>{metadata.services.length} monitored services</span>
              </div>
            </div>
          ) : null}
        </div>
        {metadata ? (
          <Dashboard metadata={metadata} />
        ) : error ? (
          <RequestError message={error.message} retry={() => void refetch()} />
        ) : (
          <DashboardSkeleton />
        )}
      </main>
    </>
  );
}

function Dashboard({ metadata }: { metadata: Metadata }) {
  const [defaults] = useState<Filters>(() => ({
    from: presetStart(metadata, 30),
    to: metadata.dateRange.max,
    service: "",
    search: "",
  }));
  const [filters, setFilters] = useState(defaults);
  const invalid =
    !filters.from || !filters.to
      ? "Choose both a start and end date."
      : filters.from > filters.to
        ? "Start date must be on or before end date."
        : null;
  const normalizedSearch = filters.search.trim().toLowerCase();
  const search = useDebouncedValue(normalizedSearch, 220);
  const searchPending = search !== normalizedSearch;
  const {
    data: result,
    isFetching,
    isPlaceholderData,
    error,
    refetch,
  } = useQuery({
    ...dashboardQuery({ ...filters, search }),
    enabled: !invalid && !searchPending,
  });
  const [lastResult, setLastResult] = useState<DashboardResponse>();
  if (result && !isPlaceholderData && result !== lastResult) {
    setLastResult(result);
  }
  const data = invalid || searchPending ? lastResult : (result ?? lastResult);
  const isUpdating =
    !invalid && (isFetching || isPlaceholderData || searchPending);
  const showSkeleton = useDebouncedValue(isUpdating, 160) && isUpdating;
  const currentError = !invalid && !searchPending && !isFetching ? error : null;

  useEffect(() => {
    // Fetch the chart chunk alongside dashboard data.
    void loadTrendCharts().catch(() => undefined);
  }, []);

  const changeFilters = useCallback((changes: Partial<Filters>) => {
    setFilters((current) => ({ ...current, ...changes }));
  }, []);
  const reset = useCallback(() => {
    setFilters(defaults);
    document.getElementById(serviceSelectId)?.focus({ preventScroll: true });
  }, [defaults]);
  const investigate = useCallback((service: string) => {
    setFilters((current) => ({ ...current, service }));
    document.getElementById(serviceSelectId)?.focus();
  }, []);

  return (
    <>
      <DashboardFilters
        filters={filters}
        metadata={metadata}
        invalid={invalid}
        onChange={changeFilters}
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
                : invalid || currentError
                  ? "Showing previous results"
                  : ""}
            </span>
          </div>
          {currentError ? (
            <RequestError
              message={currentError.message}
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
      ) : invalid ? null : currentError ? (
        <RequestError
          message={currentError.message}
          retry={() => void refetch()}
        />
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

function RequestError({
  message,
  retry,
}: {
  message: string;
  retry: () => void;
}) {
  return (
    <div className="feedback-panel feedback-error" role="alert">
      <CircleAlert aria-hidden="true" size={22} />
      <div>
        <h2>Unable to update dashboard</h2>
        <p>{message}</p>
      </div>
      <Button variant="outline" onClick={retry}>
        <RotateCcw aria-hidden="true" data-icon="inline-start" /> Try again
      </Button>
    </div>
  );
}
