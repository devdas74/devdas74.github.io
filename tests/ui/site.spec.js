const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;

const viewports = [
  { name: "small mobile", width: 360, height: 800 },
  { name: "mobile", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
];

test("homepage renders the developer identity and main sections", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const response = await page.goto("/");
  expect(response.status()).toBe(200);
  await expect(page).toHaveTitle(/Devdas74/);
  await expect(page.locator("main h1")).toContainText("Building digital");
  await expect(page.locator("main h1")).toContainText("experiences with intent.");
  await expect(page.locator(".hero-lede")).toHaveText("I'm Devdas74, an independent developer building Android and web products.");
  await expect(page.locator(".hero-meta")).toHaveCount(0);
  await expect(page.locator("#about .text-link")).toHaveText("About LiveStagix ↗");
  await expect(page.locator("#about .text-link")).toHaveAttribute("href", "https://livestagix.devdas74.com/about/");
  await expect(page.locator("#projects .section-note")).toHaveCount(0);
  await expect(page.locator(".brand-avatar")).toHaveAttribute("src", /avatars\.githubusercontent\.com\/u\/132875066/);
  await expect(page.locator(".profile-core img")).toBeVisible();
  await expect(page.locator("#primary-nav")).toBeAttached();
  await expect(page.locator(".site-footer")).toBeVisible();
  await expect(page.locator('link[rel="stylesheet"][href^="styles.css"]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

for (const viewport of viewports) {
  test("layout has no horizontal overflow at " + viewport.name, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/");
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(dimensions.document, "document width must fit viewport").toBeLessThanOrEqual(dimensions.viewport + 1);
  });
}

test("mobile visual polish keeps the hero and project cards compact without changing desktop sizing", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const mobile = await page.evaluate(() => {
    const visual = document.querySelector(".hero-visual");
    const art = document.querySelector(".project-art");
    const info = document.querySelector(".project-info");
    const closingHeading = document.querySelector(".closing-section h2");
    const labels = [...document.querySelectorAll(".orbit-label")];
    return {
      heroMinHeight: getComputedStyle(visual).minHeight,
      heroTransform: getComputedStyle(visual).transform,
      projectArtMinHeight: getComputedStyle(art).minHeight,
      projectInfoPadding: getComputedStyle(info).paddingTop,
      closingHeadingSize: parseFloat(getComputedStyle(closingHeading).fontSize),
      labelOpacity: getComputedStyle(labels[0]).opacity,
    };
  });
  expect(mobile.heroMinHeight).toBe("260px");
  expect(mobile.heroTransform).toContain("matrix(0.76");
  expect(mobile.projectArtMinHeight).toBe("210px");
  expect(mobile.projectInfoPadding).toBe("22px");
  expect(mobile.closingHeadingSize).toBeLessThanOrEqual(48);
  expect(mobile.labelOpacity).toBe("0.68");

  await page.setViewportSize({ width: 1440, height: 900 });
  const desktop = await page.evaluate(() => ({
    heroMinHeight: getComputedStyle(document.querySelector(".hero-visual")).minHeight,
    projectArtMinHeight: getComputedStyle(document.querySelector(".project-art")).minHeight,
  }));
  expect(desktop.heroMinHeight).toBe("440px");
  expect(desktop.projectArtMinHeight).toBe("250px");
});

test("mobile navigation opens, closes with Escape and restores focus", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const toggle = page.locator(".nav-toggle");
  const nav = page.locator("#primary-nav");
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(nav).toHaveClass(/is-open/);
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
  await toggle.click();
  await nav.getByRole("link", { name: "Projects" }).click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page).toHaveURL(/#projects$/);
});

test("in-page links target existing sections and external links are safe", async ({ page }) => {
  await page.goto("/");
  const result = await page.locator("a[href]").evaluateAll(links => {
    const missingTargets = [];
    const unsafeExternalLinks = [];
    for (const link of links) {
      const href = link.getAttribute("href") || "";
      if (href.startsWith("#") && href.length > 1 && !document.getElementById(href.slice(1))) missingTargets.push(href);
      if (link.target === "_blank" && !link.relList.contains("noopener")) unsafeExternalLinks.push(href);
    }
    return { missingTargets, unsafeExternalLinks };
  });
  expect(result.missingTargets).toEqual([]);
  expect(result.unsafeExternalLinks).toEqual([]);
});

test("homepage has no WCAG 2.1 A/AA axe violations", async ({ page }) => {
  await page.goto("/");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const violations = results.violations.map(item => ({
    id: item.id, impact: item.impact, description: item.description,
    targets: item.nodes.map(node => node.target),
  }));
  expect(violations, "accessibility violations").toEqual([]);
});

test("capture mobile and desktop full-page visual review screenshots", async ({ page }, testInfo) => {
  test.skip(process.env.CAPTURE_VISUAL_BASELINES !== "true", "Enable the manual workflow screenshot option.");
  for (const viewport of [
    { name: "mobile", width: 390, height: 844 },
    { name: "desktop", width: 1440, height: 900 },
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await page.locator("[data-livestagix-release-date]").waitFor();
    await page.waitForFunction(() => {
      const date = document.querySelector("[data-livestagix-release-date]");
      return date && date.textContent.trim() !== "Release feed loading";
    });
    await page.screenshot({ path: testInfo.outputPath("visual-review-" + viewport.name + ".png"), fullPage: true, animations: "disabled" });
  }
});
