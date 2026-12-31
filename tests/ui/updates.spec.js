const { test, expect } = require("@playwright/test");

test("project discovery cards explain both products and link to their destinations", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#projects")).toContainText("mobile-first social quiz platform");
  await expect(page.locator("#projects")).toContainText("gyro-responsive photo motion");
  await expect(page.locator("#projects a[href='https://friendcheck.ai.studio']")).toBeVisible();
  await expect(page.locator("#projects a[href='https://livestagix.github.io/']")).toBeVisible();
});

test("updates navigation and section are connected", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('.primary-nav a[href="#updates"]')).toBeAttached();
  await expect(page.locator("#updates")).toBeVisible();
  await expect(page.locator("#updates")).toContainText("Updates worth tracking");
  await expect(page.locator("#updates")).toContainText("FRIENDCHECK");
  await expect(page.locator("#updates")).toContainText("LIVESTAGIX");
});

test("LiveStagix release metadata renders from the public release feed", async ({ page }) => {
  await page.route("https://raw.githubusercontent.com/LiveStagix/livestagix.github.io/main/release.json", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      schema_version: 1,
      tag_name: "v1.85",
      name: "LiveStagix 1.85",
      published_at: "2026-11-12T13:10:10Z",
      html_url: "https://github.com/LiveStagix/LiveWP-Releases/releases/tag/v1.85",
    }),
  }));
  await page.goto("/");
  await expect(page.locator("[data-livestagix-release-title]")).toHaveText("LiveStagix 1.85");
  await expect(page.locator("[data-livestagix-release-summary]")).toContainText("v1.85");
  await expect(page.locator("[data-livestagix-release-link]")).toHaveAttribute("href", "https://github.com/LiveStagix/LiveWP-Releases/releases/tag/v1.85");
  await expect(page.locator("[data-livestagix-release]")).toContainText("v1.85");
});

test("release feed failure leaves safe official links and readable fallback text", async ({ page }) => {
  await page.route("https://raw.githubusercontent.com/LiveStagix/livestagix.github.io/main/release.json", route => route.abort());
  await page.goto("/");
  await expect(page.locator("[data-livestagix-release-date]")).toHaveText("Release feed unavailable");
  await expect(page.locator("[data-livestagix-release]")).toContainText("see official release channel");
  await expect(page.locator("[data-livestagix-release-link]")).toHaveAttribute("href", "https://github.com/LiveStagix/LiveWP-Releases/releases/latest");
});
