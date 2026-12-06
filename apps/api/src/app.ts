import "reflect-metadata";
import { fileURLToPath } from "node:url";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module.js";
import { webAssetsPath } from "./config/paths.js";

export async function createApp(options: {
  serveWeb: boolean;
  quiet?: boolean;
}) {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: options.quiet ? false : undefined,
  });
  app.disable("x-powered-by");
  app.enableCors({ origin: "*", methods: ["GET"] });
  if (options.serveWeb) {
    app.useStaticAssets(fileURLToPath(webAssetsPath));
  }
  return app;
}
