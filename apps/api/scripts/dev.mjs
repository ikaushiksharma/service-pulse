import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const compiler = fileURLToPath(
  new URL("../../../node_modules/typescript/bin/tsc", import.meta.url),
);
const children = [
  spawn(
    process.execPath,
    [compiler, "-p", "tsconfig.build.json", "--watch", "--preserveWatchOutput"],
    { stdio: "inherit" },
  ),
  spawn(process.execPath, ["--watch", "dist/main.js", "--api-only"], {
    stdio: "inherit",
  }),
];

function stop() {
  for (const child of children) child.kill();
}

process.once("SIGINT", stop);
process.once("SIGTERM", stop);
for (const child of children) {
  child.once("exit", (code) => {
    if (code) process.exitCode = code;
    stop();
  });
}
