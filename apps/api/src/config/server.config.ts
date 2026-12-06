export function getServerConfig(env: NodeJS.ProcessEnv, apiOnly: boolean) {
  const port = apiOnly ? 3001 : Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535.");
  }
  return {
    port,
    host: apiOnly ? "127.0.0.1" : (env.HOST ?? "127.0.0.1"),
    serveWeb: !apiOnly,
  };
}
