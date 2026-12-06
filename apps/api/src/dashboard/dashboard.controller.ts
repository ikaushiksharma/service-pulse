import { Controller, Get, Inject, Query } from "@nestjs/common";
import type {
  DashboardResponse,
  Filters,
  Metadata,
} from "@service-pulse/contracts";
import { DashboardService } from "./dashboard.service.js";
import { DashboardQueryPipe } from "./pipes/dashboard-query.pipe.js";

@Controller("api")
export class DashboardController {
  constructor(
    @Inject(DashboardService)
    private readonly dashboardService: DashboardService,
  ) {}

  @Get("metadata")
  metadata(): Metadata {
    return this.dashboardService.metadata();
  }

  @Get("dashboard")
  dashboard(@Query(DashboardQueryPipe) filters: Filters): DashboardResponse {
    return this.dashboardService.dashboard(filters);
  }
}
