import request from "supertest";
import { describe, expect, it } from "vitest";
import handler from "./app.js";

describe("HTTP API", () => {
  const get = (path: string) => request(handler).get(path);

  it("serves the historical bounds and all normalized services", async () => {
    const [{ status, body }, dashboard] = await Promise.all([
      get("/api/metadata"),
      get("/api/dashboard"),
    ]);
    expect(status).toBe(200);
    expect(dashboard.status).toBe(200);
    expect(body.services).toContain("payments-api");
    expect(body.dateRange).toEqual({ min: "2026-10-01", max: "2026-10-30" });
  });

  it("allows a separately hosted dashboard to read the API", async () => {
    const response = await get("/api/metadata").set(
      "Origin",
      "https://dashboard.example.com",
    );
    expect(response.status).toBe(200);
    expect(response.headers["access-control-allow-origin"]).toBe("*");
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
