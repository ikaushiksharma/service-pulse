import { createApp } from "./app.js";

const apiOnly = process.argv.includes("--api-only");
const port = apiOnly ? 3001 : Number(process.env.PORT ?? 3000);
const host = apiOnly ? "127.0.0.1" : (process.env.HOST ?? "127.0.0.1");

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

const app = await createApp({ serveWeb: !apiOnly });
app.enableShutdownHooks();
await app.listen(port, host);
console.log(
  `Service Pulse ${apiOnly ? "API" : "dashboard"} listening on port ${port}`,
);
