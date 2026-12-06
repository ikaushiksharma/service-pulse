import type {
  DataQualityReport,
  Metadata,
  ObservationKey,
} from "@service-pulse/contracts";

export interface UsageRecord extends ObservationKey {
  requests: number;
  errors: number;
  p95Ms: number | null;
  costCents: number | null;
}

export interface Dataset {
  metadata: Metadata;
  records: UsageRecord[];
  quality: DataQualityReport;
}
