import { Module } from "@nestjs/common";
import { UsageModule } from "../usage/usage.module.js";
import { DashboardController } from "./dashboard.controller.js";
import { DashboardService } from "./dashboard.service.js";
import { DashboardQueryPipe } from "./pipes/dashboard-query.pipe.js";

@Module({
  imports: [UsageModule],
  controllers: [DashboardController],
  providers: [DashboardService, DashboardQueryPipe],
})
export class DashboardModule {}
