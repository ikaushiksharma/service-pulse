import { createApp } from "./app.js";

const apiOnly = process.argv.includes("--api-only");
const app = await createApp({ serveWeb: !apiOnly });
await app.listen(apiOnly ? 3001 : 3000, "127.0.0.1");
console.log(
  `Service Pulse ${apiOnly ? "API" : "dashboard"} at http://127.0.0.1:${apiOnly ? 3001 : 3000}`,
);
