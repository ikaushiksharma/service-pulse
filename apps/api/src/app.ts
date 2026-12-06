import "reflect-metadata";
import type { IncomingMessage, RequestListener, ServerResponse } from "node:http";
import { fileURLToPath } from "node:url";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module.js";
import { webAssetsPath } from "./config/paths.js";

export async function createApp(options: { serveWeb: boolean }) {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    abortOnError: false,
  });
  app.disable("x-powered-by");
  app.enableCors({ origin: "*", methods: ["GET"] });
  if (options.serveWeb) {
    app.useStaticAssets(fileURLToPath(webAssetsPath));
  }
  return app;
}

async function initializeRequestListener(): Promise<RequestListener> {
  const app = await createApp({ serveWeb: false });
  await app.init();
  return app.getHttpAdapter().getInstance();
}

let requestListener: Promise<RequestListener> | undefined;

export default async function handler(
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  // Concurrent invocations share one Nest initialization on each function instance.
  requestListener ??= initializeRequestListener().catch((error: unknown) => {
    requestListener = undefined;
    throw error;
  });

  const dispatch = await requestListener;
  dispatch(request, response);
}
