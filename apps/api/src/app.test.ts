import type { Server } from "node:http";
import { Duplex } from "node:stream";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "./app.js";

describe("HTTP API", () => {
  let app: Awaited<ReturnType<typeof createApp>>;
  beforeAll(async () => {
    app = await createApp({ serveWeb: false, quiet: true });
    await app.init();
  });
  afterAll(async () => app?.close());

  async function get(path: string) {
    // Feed the real HTTP adapter through an in-memory connection so tests need no TCP port.
    const server: Server = app.getHttpServer();
    const response = await new Promise<string>((resolve, reject) => {
      const chunks: Buffer[] = [];
      let sent = false;
      const socket = new Duplex({
        read() {
          if (sent) return;
          sent = true;
          this.push(
            `GET ${path} HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n`,
          );
        },
        write(chunk, _encoding, done) {
          chunks.push(Buffer.from(chunk));
          done();
        },
      });
      socket.once("error", reject);
      socket.once("finish", () =>
        resolve(Buffer.concat(chunks).toString("utf8")),
      );
      server.emit("connection", socket);
    });
    const [head, body] = response.split("\r\n\r\n");
    return { status: Number(head.split(" ")[1]), body: JSON.parse(body) };
  }

  it("serves the historical bounds and all normalized services", async () => {
    const { status, body } = await get("/api/metadata");
    expect(status).toBe(200);
    expect(body.services).toContain("payments-api");
    expect(body.dateRange).toEqual({ min: "2026-10-01", max: "2026-10-30" });
  });

  it("returns a filtered result and a valid empty result", async () => {
    const filtered = await get(
      "/api/dashboard?service=search&from=2026-10-30&to=2026-10-30&search=AP-SOUTHEAST",
    );
    expect(filtered.status).toBe(200);
    expect(filtered.body.summary.totalRequests).toBe(276439);
    expect(filtered.body.insights).toEqual([]);
    const empty = await get("/api/dashboard?search=unmatched");
    expect(empty.status).toBe(200);
    expect(empty.body.summary.errorRate).toBeNull();
  });

  it("returns actionable 400 responses without a stack trace", async () => {
    for (const query of [
      "from=invalid",
      "from=2026-10-10&to=2026-10-01",
      "service=unknown",
      "service=ledger&service=search",
    ]) {
      const { status, body } = await get(`/api/dashboard?${query}`);
      expect(status).toBe(400);
      expect(body.message).toEqual(expect.any(String));
      expect(body).not.toHaveProperty("stack");
    }
  });
});
