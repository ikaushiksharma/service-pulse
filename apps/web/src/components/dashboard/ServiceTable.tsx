import type { ServiceSummary, Trend } from "@service-pulse/contracts";
import { ArrowDown, ArrowDownUp, ArrowUp } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { count, currency, latency, rate } from "@/lib/format";

type SortKey =
  | "totalRequests"
  | "totalErrors"
  | "errorRate"
  | "medianDailyP95Ms"
  | "totalCostUsd";
const columns: {
  key: SortKey;
  label: string;
  format: (value: number | null) => string;
}[] = [
  {
    key: "totalRequests",
    label: "Requests",
    format: (value) => (value === null ? "—" : count(value)),
  },
  {
    key: "totalErrors",
    label: "Errors",
    format: (value) => (value === null ? "—" : count(value)),
  },
  { key: "errorRate", label: "Error rate", format: rate },
  { key: "medianDailyP95Ms", label: "Median daily p95", format: latency },
  { key: "totalCostUsd", label: "Usage cost", format: currency },
];

const labels: Record<Trend, string> = {
  deteriorating: "Deteriorating",
  stable: "Stable",
  improving: "Improving",
  insufficient: "Insufficient data",
};

const priority = { critical: 2, warning: 1 };

export function ServiceTable({
  services,
  onInvestigate,
}: {
  services: ServiceSummary[];
  onInvestigate: (service: string) => void;
}) {
  const [sort, setSort] = useState<{
    key: SortKey;
    direction: "ascending" | "descending";
  }>();
  const rows = services.toSorted((a, b) => {
    if (!sort) {
      const aPriority = a.severity ? priority[a.severity] : 0;
      const bPriority = b.severity ? priority[b.severity] : 0;
      if (aPriority !== bPriority) return bPriority - aPriority;
    }
    const key = sort?.key ?? "errorRate";
    const first = a[key];
    const second = b[key];
    if (first === second)
      return (
        a.service.localeCompare(b.service) || a.region.localeCompare(b.region)
      );
    if (first === null) return 1;
    if (second === null) return -1;
    return sort?.direction === "ascending" ? first - second : second - first;
  });
  return (
    <section aria-labelledby="services-heading" className="dashboard-section">
      <div className="section-heading">
        <div>
          <h2 id="services-heading">Service breakdown</h2>
          <p>Metrics for the selected date range</p>
        </div>
        <Badge className="service-count">
          {services.length}{" "}
          {services.length === 1 ? "service region" : "service regions"}
        </Badge>
      </div>
      <section
        className="table-shell"
        aria-label="Scrollable service breakdown"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: Make the overflowing table scrollable by keyboard.
        tabIndex={0}
      >
        <table>
          <thead>
            <tr>
              <th scope="col">Service</th>
              <th scope="col">Region</th>
              {columns.map(({ key, label }) => {
                const direction =
                  sort?.key === key ? sort.direction : undefined;
                const Icon =
                  direction === "ascending"
                    ? ArrowUp
                    : direction === "descending"
                      ? ArrowDown
                      : ArrowDownUp;
                return (
                  <th
                    key={key}
                    scope="col"
                    aria-sort={direction}
                    className="numeric"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setSort({
                          key,
                          direction:
                            direction === "descending"
                              ? "ascending"
                              : "descending",
                        })
                      }
                    >
                      {label}
                      <Icon aria-hidden="true" size={13} />
                    </button>
                  </th>
                );
              })}
              <th scope="col">Trend</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={`${row.service}/${row.region}`}
                className={row.severity ? "flagged-row" : undefined}
              >
                <th scope="row">
                  <button
                    type="button"
                    onClick={() => onInvestigate(row.service)}
                  >
                    {row.service}
                  </button>
                </th>
                <td className="region-cell">{row.region}</td>
                {columns.map(({ key, format }) => (
                  <td key={key} className="numeric">
                    {format(row[key])}
                  </td>
                ))}
                <td>
                  <Badge className={`trend-${row.trend}`}>
                    <span className="status-dot" />
                    {labels[row.trend]}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </section>
  );
}
