import { Inject, Injectable } from "@nestjs/common";
import type {
  DashboardResponse,
  Filters,
  Metadata,
} from "@service-pulse/contracts";
import type { Dataset } from "../usage/types/usage.js";
import { USAGE_DATASET } from "../usage/usage-dataset.provider.js";
import { buildDashboard } from "./analytics/build-dashboard.js";

@Injectable()
export class DashboardService {
  constructor(@Inject(USAGE_DATASET) private readonly dataset: Dataset) {}

  metadata(): Metadata {
    return this.dataset.metadata;
  }

  dashboard(filters: Filters): DashboardResponse {
    return buildDashboard(this.dataset, filters);
  }
}
