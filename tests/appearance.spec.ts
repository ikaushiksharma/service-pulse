import { expect, test } from "@playwright/test";

test.use({ timezoneId: "America/Los_Angeles" });

test("selects calendar dates in local time without replacing results", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByText("44.13M")).toBeVisible();
  const table = page.getByRole("table");
  const originalTable = await table.elementHandle();
  const start = page.getByRole("button", { name: "Start date", exact: true });
  await start.click();
  const startCalendar = page.getByRole("dialog", {
    name: "Start date calendar",
  });
  await expect(startCalendar).toBeVisible();
  const filterChanged = page.waitForResponse(
    (response) =>
      new URL(response.url()).searchParams.get("from") === "2026-10-15",
  );
  await startCalendar
    .getByRole("button", { name: /October 15th, 2026/ })
    .click();
  await filterChanged;
  await expect(start).toHaveText("Oct 15, 2026");
  await expect(start).toBeFocused();
  await expect(page.locator(".results-range")).toContainText(/Oct 15.+30/);
  expect(
    await table.evaluate(
      (element, original) => element === original,
      originalTable,
    ),
  ).toBe(true);

  const end = page.getByRole("button", { name: "End date", exact: true });
  await end.focus();
  await page.keyboard.press("Enter");
  const endCalendar = page.getByRole("dialog", { name: "End date calendar" });
  await expect(
    endCalendar.getByRole("button", { name: /October 30th, 2026/ }),
  ).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expect(end).toHaveText("Oct 29, 2026");
  await expect(page.locator(".results-range")).toContainText(/Oct 15.+29/);
});

test("follows the system theme until a saved preference overrides it", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByText("44.13M")).toBeVisible();
  const theme = page.getByRole("button", { name: "Dark mode" });
  await expect(theme).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await theme.click();
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  await page.reload();
  await expect(theme).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  await theme.click();
  await page.emulateMedia({ colorScheme: "light" });
  await page.reload();
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await page.getByRole("button", { name: "End date", exact: true }).click();
  const calendar = page.getByRole("dialog", { name: "End date calendar" });
  await expect(calendar).toBeVisible();
  await expect(calendar).toHaveCSS("background-color", "rgb(29, 42, 64)");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
});
