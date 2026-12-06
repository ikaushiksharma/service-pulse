import { useQuery } from "@tanstack/react-query";
import { CalendarDays } from "lucide-react";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { RequestError } from "@/components/dashboard/RequestError";
import { DashboardSkeleton } from "@/components/dashboard/Summary";
import { Header } from "@/components/layout/Header";
import { metadataQuery } from "@/lib/dashboard-queries";
import { rangeLabel } from "@/utils/format";

export function DashboardPage() {
  const { data: metadata, error, refetch } = useQuery(metadataQuery);
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to dashboard
      </a>
      <Header />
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
          <DashboardView metadata={metadata} />
        ) : error ? (
          <RequestError message={error.message} retry={() => void refetch()} />
        ) : (
          <DashboardSkeleton />
        )}
      </main>
    </>
  );
}
