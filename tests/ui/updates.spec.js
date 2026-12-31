const { test, expect } = require("@playwright/test");

test("project discovery cards explain both products and link to their destinations", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#projects")).toContainText("mobile-first social quiz platform");
  await expect(page.locator("#projects")).toContainText("gyro-responsive photo motion");
  await expect(page.locator("#projects a[href='https://friendcheck.devdas74.com']")).toBeVisible();
  await expect(page.locator("#projects a[href='https://livestagix.devdas74.com/']")).toBeVisible();
  await expect(page.locator("#projects a[href*='github.io']")).toHaveCount(0);
});

test("updates navigation and section are connected", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('.primary-nav a[href="#updates"]')).toBeAttached();
  await expect(page.locator("#updates")).toBeVisible();
  await expect(page.locator("#updates")).toContainText("Project updates");
  await expect(page.locator("#updates .update-card")).toHaveCount(1);
  await expect(page.locator("#updates .update-release")).toBeVisible();
  await expect(page.locator("#updates")).toContainText("LIVESTAGIX");
  await expect(page.locator("#updates")).not.toContainText("FRIENDCHECK");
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

test("Updates card uses a restrained single-column width on desktop and mobile", async ({ page }) => {
  await page.goto("/");
  const card = page.locator("#updates .update-card");
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    const dimensions = await card.evaluate(element => {
      const rect = element.getBoundingClientRect();
      return { width: rect.width, left: rect.left, right: rect.right, viewport: document.documentElement.clientWidth };
    });
    expect(dimensions.width).toBeGreaterThan(0);
    expect(dimensions.right).toBeLessThanOrEqual(dimensions.viewport + 1);
    if (viewport.width > 640) expect(dimensions.width).toBeLessThanOrEqual(781);
  }
});

test("malformed release JSON keeps the safe official fallback", async ({ page }) => {
  await page.route("https://raw.githubusercontent.com/LiveStagix/livestagix.github.io/main/release.json", route => route.fulfill({
    status: 200, contentType: "application/json", body: "{not valid json",
  }));
  await page.goto("/");
  await expect(page.locator("[data-livestagix-release-date]")).toHaveText("Release feed unavailable");
  await expect(page.locator("[data-livestagix-release-link]")).toHaveAttribute("href", "https://github.com/LiveStagix/LiveWP-Releases/releases/latest");
});

test("unsafe or empty release metadata is rejected", async ({ page }) => {
  await page.route("https://raw.githubusercontent.com/LiveStagix/livestagix.github.io/main/release.json", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      schema_version: 1,
      tag_name: "v1.99",
      name: "LiveStagix 1.99",
      published_at: "2026-11-12T13:10:10Z",
      html_url: "https://example.com/fake-release",
    }),
  }));
  await page.goto("/");
  await expect(page.locator("[data-livestagix-release-date]")).toHaveText("Release feed unavailable");
  await expect(page.locator("[data-livestagix-release-link]")).toHaveAttribute("href", "https://github.com/LiveStagix/LiveWP-Releases/releases/latest");
});
