import type {
  DashboardResponse,
  Filters,
  Metadata,
} from "@service-pulse/contracts";
import {
  Activity,
  Archive,
  CalendarDays,
  CircleAlert,
  Inbox,
  RotateCcw,
} from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { DataQuality } from "@/components/dashboard/DataQuality";
import {
  DashboardFilters,
  presetStart,
  serviceSelectId,
} from "@/components/dashboard/Filters";
import { Insights } from "@/components/dashboard/Insights";
import { ServiceTable } from "@/components/dashboard/ServiceTable";
import {
  DashboardSkeleton,
  SummaryCards,
} from "@/components/dashboard/Summary";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { rangeLabel } from "@/lib/format";
import { useApi } from "@/lib/useApi";

const TrendCharts = lazy(() => import("@/components/dashboard/Trends"));

export function DashboardPage() {
  const [attempt, setAttempt] = useState(0);
  const metadata = useApi<Metadata>("/api/metadata", attempt);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to dashboard
      </a>
      <header className="topbar">
        <div className="shell topbar-inner">
          <div className="brand">
            <span>
              <Activity aria-hidden="true" size={22} />
            </span>
            Service Pulse
          </div>
          <div className="dataset-indicator">
            <Archive aria-hidden="true" size={14} /> Historical data
          </div>
        </div>
      </header>
      <main className="shell dashboard" id="main" tabIndex={-1}>
        {metadata.status === "success" ? (
          <Dashboard metadata={metadata.data} />
        ) : (
          <>
            <div className="page-heading">
              <h1>Operations overview</h1>
            </div>
            {metadata.status === "error" ? (
              <RequestError
                message={metadata.message}
                retry={() => setAttempt((value) => value + 1)}
              />
            ) : (
              <DashboardSkeleton />
            )}
          </>
        )}
      </main>
    </>
  );
}

function Dashboard({ metadata }: { metadata: Metadata }) {
  const defaults: Filters = {
    from: presetStart(metadata, 30),
    to: metadata.dateRange.max,
    service: "",
    search: "",
  };
  const [filters, setFilters] = useState<Filters>(defaults);
  const [attempt, setAttempt] = useState(0);
  const invalid =
    !filters.from || !filters.to
      ? "Choose both a start and end date."
      : filters.from > filters.to
        ? "Start date must be on or before end date."
        : null;
  const params = new URLSearchParams({
    ...filters,
    search: filters.search.trim().toLowerCase(),
  });
  const response = useApi<DashboardResponse>(
    invalid ? null : `/api/dashboard?${params}`,
    attempt,
  );

  function reset() {
    setFilters(defaults);
    document.getElementById(serviceSelectId)?.focus({ preventScroll: true });
  }

  function investigate(service: string) {
    setFilters((current) => ({ ...current, service }));
    document.getElementById(serviceSelectId)?.focus();
  }

  return (
    <>
      <div className="page-heading">
        <h1>Operations overview</h1>
        <p>
          <CalendarDays aria-hidden="true" size={16} />{" "}
          {rangeLabel(metadata.dateRange.min, metadata.dateRange.max)}{" "}
          <span className="meta-divider" /> {metadata.services.length} services
          in dataset
        </p>
      </div>
      <DashboardFilters
        filters={filters}
        metadata={metadata}
        invalid={invalid}
        onChange={(changes) =>
          setFilters((current) => ({ ...current, ...changes }))
        }
        onReset={reset}
      />
      {invalid ? null : response.status === "loading" ? (
        <DashboardSkeleton />
      ) : response.status === "error" ? (
        <RequestError
          message={response.message}
          retry={() => setAttempt((value) => value + 1)}
        />
      ) : response.data.services.length === 0 ? (
        <>
          <div className="feedback-panel" role="status">
            <Inbox aria-hidden="true" size={22} />
            <h2>No matching observations</h2>
            <p>Change the service, search or date range to see more data.</p>
            <Button variant="outline" onClick={reset}>
              Reset filters
            </Button>
          </div>
          <DataQuality quality={response.data.dataQuality} />
        </>
      ) : (
        <DashboardContent data={response.data} onInvestigate={investigate} />
      )}
    </>
  );
}

function DashboardContent({
  data,
  onInvestigate,
}: {
  data: DashboardResponse;
  onInvestigate: (service: string) => void;
}) {
  return (
    <>
      <SummaryCards summary={data.summary} />
      <Insights data={data} onInvestigate={onInvestigate} />
      <Suspense
        fallback={
          <Skeleton className="mt-6 h-64" aria-label="Loading charts" />
        }
      >
        <TrendCharts data={data} />
      </Suspense>
      <ServiceTable services={data.services} onInvestigate={onInvestigate} />
      <DataQuality quality={data.dataQuality} />
    </>
  );
}

function RequestError({
  message,
  retry,
}: {
  message: string;
  retry: () => void;
}) {
  return (
    <div className="feedback-panel" role="alert">
      <CircleAlert aria-hidden="true" size={22} />
      <h2>Unable to load dashboard</h2>
      <p>{message}</p>
      <Button variant="outline" onClick={retry}>
        <RotateCcw aria-hidden="true" data-icon="inline-start" /> Try again
      </Button>
    </div>
  );
}
