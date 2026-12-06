import type { DataQualityReport, QualityCode } from "@service-pulse/contracts";
import { ChevronDown, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { shortDate } from "@/utils/format";

const labels: Record<QualityCode, string> = {
  invalid_record: "Invalid record",
  normalized_identifier: "Normalized identifier",
  out_of_order: "Out of order",
  exact_duplicate: "Exact duplicate",
  conflicting_records: "Conflicting records",
  missing_observation: "Missing observation",
  missing_latency: "Missing latency",
  invalid_latency: "Invalid latency",
  invalid_cost: "Invalid cost",
};

export function DataQuality({ quality }: { quality: DataQualityReport }) {
  const metrics = [
    ["Source rows", quality.inputRecords],
    ["Usable rows", quality.usableRecords],
    ["Duplicate rows removed", quality.exactDuplicatesRemoved],
    ["Conflicting rows excluded", quality.conflictingRecordsExcluded],
    ["Invalid rows excluded", quality.invalidRecordsExcluded],
    ["Missing latency values", quality.missingLatencyValues],
    ["Invalid latency values", quality.invalidLatencyValues],
    ["Cost values excluded", quality.invalidCostValues],
    ["Missing service-days", quality.missingServiceDays],
    ["Rows with normalized IDs", quality.normalizedIdentifiers],
  ] as const;
  return (
    <details className="quality-panel dashboard-section">
      <summary>
        <span className="quality-icon">
          <ShieldCheck aria-hidden="true" size={20} />
        </span>
        <span className="quality-title">
          <strong>Data quality</strong>
          <small>Whole dataset</small>
        </span>
        <Badge className="service-count">
          {quality.usableRecords} of {quality.inputRecords} rows usable
        </Badge>
        <ChevronDown className="quality-chevron" aria-hidden="true" size={18} />
      </summary>
      <div className="quality-content">
        <dl className="quality-counts">
          {metrics.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <ul className="quality-issues">
          {quality.issues.map(({ code, observation, detail, sourceRows }) => (
            <li
              key={`${code}-${observation?.date}-${observation?.service}-${observation?.region}-${sourceRows.join("-")}`}
            >
              <strong>{labels[code]}</strong>
              {observation && (
                <span>
                  {shortDate(observation.date)} · {observation.service} ·{" "}
                  {observation.region}
                </span>
              )}
              <p>
                {detail}
                {sourceRows.length > 0 &&
                  ` Source ${sourceRows.length === 1 ? "row" : "rows"} ${sourceRows.join(", ")}.`}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
