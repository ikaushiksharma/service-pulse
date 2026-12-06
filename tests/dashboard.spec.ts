import { expect, test } from "@playwright/test";

const dashboardApi = "**/api/dashboard?*";

test("updates filter results in place and reuses fresh cached responses", async ({
  page,
}) => {
  const release = Promise.withResolvers<void>();
  const requests: string[] = [];
  await page.route(dashboardApi, async (route) => {
    const { searchParams } = new URL(route.request().url());
    const preset = searchParams.get("from") ?? "";
    requests.push(preset);
    if (preset === "2026-10-24") await release.promise;
    await route.continue();
  });

  await page.goto("/");
  await expect(page.getByText("44.13M")).toBeVisible();
  const table = page.getByRole("table");
  const plot = page
    .getByRole("region", { name: "Daily p95 latency chart" })
    .locator("svg.recharts-surface")
    .first();
  await expect(plot).toBeVisible();
  await page.getByRole("button", { name: "Requests", exact: true }).click();
  await page.getByRole("combobox", { name: "Show latency for" }).click();
  await page.getByRole("option", { name: "auth-api", exact: true }).click();
  const originalTable = await table.elementHandle();
  const originalPlot = await plot.elementHandle();

  try {
    await page.getByRole("radio", { name: "7 days" }).click();
    await expect(page.getByText("Updating results…")).toBeVisible();
    await expect(page.locator(".metric-placeholder")).toHaveCount(3);
    await expect(table.getByRole("row")).toHaveCount(9);
    expect(
      await table.evaluate(
        (element, original) => element === original,
        originalTable,
      ),
    ).toBe(true);
    expect(
      await plot.evaluate(
        (element, original) => element === original,
        originalPlot,
      ),
    ).toBe(true);
  } finally {
    release.resolve();
  }

  await expect(page.locator(".results-range")).toContainText(/Oct 24.+30/);
  await expect(
    table.getByRole("columnheader", { name: "Requests" }),
  ).toHaveAttribute("aria-sort", "descending");
  await expect(
    page.getByRole("combobox", { name: "Show latency for" }),
  ).toHaveText("auth-api");
  await page.getByRole("radio", { name: "30 days" }).click();
  await expect(page.getByText("44.13M")).toBeVisible();
  await page.getByRole("radio", { name: "7 days" }).click();
  await expect(page.locator(".results-range")).toContainText(/Oct 24.+30/);
  expect(requests).toEqual(["2026-10-01", "2026-10-24"]);
});

test("keeps previous results through an error, retries and supports a narrow viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let fail = true;
  await page.route(dashboardApi, async (route) => {
    const { searchParams } = new URL(route.request().url());
    if (fail && searchParams.get("service") === "search") {
      fail = false;
      await route.fulfill({ status: 500, json: {} });
      return;
    }
    await route.continue();
  });

  await page.goto("/");
  await expect(page.getByText("44.13M")).toBeVisible();
  const service = page.getByRole("combobox", { name: "Service", exact: true });
  await service.focus();
  await page.keyboard.press("Enter");
  await page
    .getByRole("option", { name: "search", exact: true })
    .press("Enter");
  await expect(page.getByRole("alert")).toContainText(
    "Unable to update dashboard",
  );
  await expect(page.getByText("Showing previous results")).toBeVisible();
  await expect(page.getByText("44.13M")).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("6.93M")).toBeVisible();
  await page.getByRole("searchbox").fill("EU-WEST");
  await expect(page.getByText("No matching observations")).toBeVisible();
  await page.getByRole("button", { name: "Reset filters" }).click();
  await expect(page.getByText("44.13M")).toBeVisible();
  await expect(page.getByRole("table").getByRole("row")).toHaveCount(9);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
});

test("debounces search and ignores a superseded response", async ({ page }) => {
  const release = Promise.withResolvers<void>();
  const searches: string[] = [];
  await page.route(dashboardApi, async (route) => {
    const term =
      new URL(route.request().url()).searchParams.get("search") ?? "";
    if (term) searches.push(term);
    if (term === "ledger") await release.promise;
    await route.continue();
  });

  try {
    await page.goto("/");
    await expect(page.getByText("44.13M")).toBeVisible();
    const search = page.getByRole("searchbox");
    const slowRequest = page.waitForRequest((request) =>
      request.url().includes("search=ledger"),
    );
    await search.pressSequentially("LeDgEr");
    await slowRequest;
    const canceledRequest = page.waitForEvent("requestfailed", {
      predicate: (request) => request.url().includes("search=ledger"),
    });
    await search.fill("REPORTS");
    await expect(page.getByRole("table").getByRole("rowheader")).toHaveText([
      "reports",
    ]);
    await canceledRequest;
    expect(searches).toEqual(["ledger", "reports"]);
  } finally {
    release.resolve();
  }
});
