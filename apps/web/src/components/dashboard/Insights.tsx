import type {
  DashboardResponse,
  ServiceInsight,
  ServiceSummary,
} from "@service-pulse/contracts";
import {
  ArrowRight,
  ArrowUpRight,
  CircleCheck,
  Info,
  TriangleAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { dateSpan, latency, rate, shortDate } from "@/utils/format";

function Insight({
  item,
  activeService,
  latest,
  onInvestigate,
}: {
  item: ServiceInsight;
  activeService: string;
  latest?: ServiceSummary["latest"];
  onInvestigate: (service: string) => void;
}) {
  return (
    <article className="investigation">
      <div className="investigation-main">
        <div className="investigation-meta">
          <Badge
            className={
              item.severity === "critical"
                ? "severity-critical"
                : "severity-warning"
            }
          >
            <TriangleAlert aria-hidden="true" size={13} />
            {item.severity === "critical" ? "Critical" : "Warning"}
          </Badge>
          <span>{item.region}</span>
        </div>
        <h3>{item.service}</h3>
        <p>
          Check recent deployments, upstream dependencies and resource
          saturation.
        </p>
      </div>
      <div className="evidence-grid">
        {item.signals.map((signal) => {
          const isError = signal.metric === "errorRate";
          const format = isError ? rate : latency;
          const latestValue = isError ? latest?.errorRate : latest?.p95Ms;
          const change = isError
            ? `+${signal.percentagePointChange?.toFixed(2)} pp`
            : `+${Math.round(signal.percentageChange ?? 0)}%`;
          return (
            <div className="evidence" key={signal.metric}>
              <p>{isError ? "Weighted error rate" : "Median daily p95"}</p>
              <strong>{format(signal.currentValue)}</strong>
              <span>
                <ArrowUpRight size={14} aria-hidden="true" /> {change}{" "}
                <small>from {format(signal.previousValue)}</small>
              </span>
              {latest && latestValue != null && (
                <p className="evidence-latest">
                  {shortDate(latest.date)} daily reading {format(latestValue)}
                </p>
              )}
            </div>
          );
        })}
      </div>
      {activeService !== item.service && (
        <Button
          className="investigate-button"
          onClick={() => onInvestigate(item.service)}
          aria-label={`Investigate ${item.service}`}
        >
          Investigate <ArrowRight aria-hidden="true" data-icon="inline-end" />
        </Button>
      )}
    </article>
  );
}

export function Insights({
  data,
  onInvestigate,
}: {
  data: DashboardResponse;
  onInvestigate: (service: string) => void;
}) {
  const { insights, comparison, services, filters } = data;
  const incomplete = services.filter(
    (service) => service.trend === "insufficient",
  ).length;
  return (
    <section
      aria-labelledby="attention-heading"
      className="dashboard-section attention"
    >
      <div className="section-heading">
        <div>
          <h2 id="attention-heading">Requires attention</h2>
          {comparison && (
            <p>
              {dateSpan(comparison.current.from, comparison.current.to)}{" "}
              compared with{" "}
              {dateSpan(comparison.previous.from, comparison.previous.to)}
            </p>
          )}
        </div>
        {insights.length > 0 && (
          <Badge className="attention-count">{insights.length} flagged</Badge>
        )}
      </div>
      {insights.length ? (
        <div className="grid gap-3">
          {insights.map((item) => (
            <Insight
              key={`${item.service}/${item.region}`}
              item={item}
              activeService={filters.service}
              latest={
                services.find(
                  ({ service, region }) =>
                    service === item.service && region === item.region,
                )?.latest
              }
              onInvestigate={onInvestigate}
            />
          ))}
          {incomplete > 0 && (
            <p className="coverage-note">
              <Info aria-hidden="true" size={15} /> {incomplete} additional{" "}
              {incomplete === 1 ? "service has" : "services have"} insufficient
              comparison data.
            </p>
          )}
        </div>
      ) : (
        <div className="insight-message">
          {incomplete ? (
            <Info aria-hidden="true" size={18} />
          ) : (
            <CircleCheck aria-hidden="true" size={18} />
          )}
          <p>
            {incomplete === services.length
              ? "Insufficient data for a seven-day comparison. Expand the date range or select a period with more observations."
              : incomplete
                ? `No deterioration detected in comparable services. ${incomplete} ${incomplete === 1 ? "service has" : "services have"} insufficient data.`
                : "No services crossed the deterioration thresholds in this comparison."}
          </p>
        </div>
      )}
    </section>
  );
}
