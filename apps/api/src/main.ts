import { createApp } from "./app.js";
import { getServerConfig } from "./config/server.config.js";

const config = getServerConfig(
  process.env,
  process.argv.includes("--api-only"),
);
const app = await createApp({ serveWeb: config.serveWeb });
app.enableShutdownHooks();
await app.listen(config.port, config.host);
console.log(
  `Service Pulse ${config.serveWeb ? "dashboard" : "API"} listening on port ${config.port}`,
);
