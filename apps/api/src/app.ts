import "reflect-metadata";
import {
  BadRequestException,
  Controller,
  Get,
  Inject,
  Injectable,
  Module,
  Query,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { fileURLToPath } from "node:url";
import { buildDashboard, InvalidFilters, parseFilters } from "./dashboard.js";
import { loadDataset } from "./usage.js";

@Injectable()
class DashboardService {
  private readonly dataset = loadDataset();

  metadata() {
    return this.dataset.metadata;
  }

  dashboard(query: unknown) {
    try {
      return buildDashboard(
        this.dataset,
        parseFilters(query, this.dataset.metadata),
      );
    } catch (error) {
      if (error instanceof InvalidFilters)
        throw new BadRequestException(error.message);
      throw error;
    }
  }
}

@Controller("api")
export class DashboardController {
  constructor(
    @Inject(DashboardService) private readonly service: DashboardService,
  ) {}

  @Get("metadata")
  metadata() {
    return this.service.metadata();
  }

  @Get("dashboard")
  dashboard(@Query() query: unknown) {
    return this.service.dashboard(query);
  }
}

@Module({ controllers: [DashboardController], providers: [DashboardService] })
class AppModule {}

export async function createApp(options: {
  serveWeb: boolean;
  quiet?: boolean;
}) {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: options.quiet ? false : undefined,
  });
  app.disable("x-powered-by");
  if (options.serveWeb) {
    app.useStaticAssets(
      fileURLToPath(new URL("../../web/dist/", import.meta.url)),
    );
  }
  return app;
}
