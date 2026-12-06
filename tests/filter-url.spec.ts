import { expect, test } from "@playwright/test";

test("opens a shared link and restores filters across reload and history", async ({
  page,
}) => {
  await page.goto(
    "/?service=search&from=2026-10-24&to=2026-10-30&search=AP-SOUTHEAST&utm_source=team#main",
  );
  const service = page.getByRole("combobox", { name: "Service", exact: true });
  const search = page.getByRole("searchbox");
  const start = page.getByRole("button", { name: "Start date", exact: true });
  const end = page.getByRole("button", { name: "End date", exact: true });
  const rows = page.getByRole("table").getByRole("rowheader");
  await expect(service).toHaveText("search");
  await expect(search).toHaveValue("AP-SOUTHEAST");
  await expect(start).toHaveText("Oct 24, 2026");
  await expect(end).toHaveText("Oct 30, 2026");
  await expect(rows).toHaveText(["search"]);

  await page.getByRole("radio", { name: "14 days" }).click();
  await expect(page).toHaveURL(/from=2026-10-17/);
  await expect(start).toHaveText("Oct 17, 2026");
  await page.reload();
  await expect(start).toHaveText("Oct 17, 2026");
  await expect(rows).toHaveText(["search"]);

  await page.goBack();
  await expect(start).toHaveText("Oct 24, 2026");
  await expect(page.locator(".results-range")).toContainText(/Oct 24.+30/);
  await page.goForward();
  await expect(start).toHaveText("Oct 17, 2026");
  await expect(page.locator(".results-range")).toContainText(/Oct 17.+30/);

  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(page).toHaveURL(/\/\?utm_source=team#main$/);
  await expect(page.getByText("44.13M")).toBeVisible();
});

test("groups search edits into one history entry", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("44.13M")).toBeVisible();
  const search = page.getByRole("searchbox");
  await search.pressSequentially("ledger");
  await expect(page).toHaveURL(/search=ledger/);
  await expect(page.getByRole("table").getByRole("rowheader")).toHaveText([
    "ledger",
  ]);

  await page.goBack();
  await expect(search).toHaveValue("");
  await expect(page.getByText("44.13M")).toBeVisible();
  await page.goForward();
  await expect(search).toHaveValue("ledger");
  await expect(page.getByRole("table").getByRole("rowheader")).toHaveText([
    "ledger",
  ]);
});

test("falls back for malformed links and allows an inverted range to be reset", async ({
  page,
}) => {
  await page.goto("/?service=unknown&from=2026-02-30&to=invalid");
  await expect(page.getByText("44.13M")).toBeVisible();
  await expect(
    page.getByRole("combobox", { name: "Service", exact: true }),
  ).toHaveText("All services");
  await page.goto("/?from=2026-10-30&to=2026-10-01");
  await expect(page.getByRole("alert")).toHaveText(
    "Start date must be on or before end date.",
  );
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText("44.13M")).toBeVisible();
});
