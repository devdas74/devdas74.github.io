# Devdas74

The central home for projects developed under the Devdas74 independent developer identity.

## Projects

- **FriendCheck** — a mobile-first social quiz platform with shareable quizzes, no-sign-up participation, live leaderboards and a private creator dashboard.
- **LiveStagix** — an Android live wallpaper app for personal photos and videos, with photo motion, device-aware preparation and media tuning.

## Website structure

- `index.html` — homepage content and semantic page structure.
- `styles.css` — shared visual system, responsive layouts and component styling.
- `script.js` — progressive enhancements for mobile navigation, the current year and LiveStagix release metadata.
- `tests/ui/updates.spec.js` — project discovery, updates navigation and release-feed regression tests.
- `tests/ui/` — Playwright browser-audit suite and pinned test dependencies.
- `.github/workflows/ui-audit.yml` — browser, responsive, interaction and accessibility audit workflow.

## Design system

The site uses a single CSS token layer in `:root` for colors, typography, spacing, radii and shared effects. Reuse existing component classes and tokens when extending the one-page site. Add isolated component styling only when a real design requirement calls for it.

The visual direction is modern sci-fi: dark surfaces, restrained cyan/violet accents, subtle orbital geometry and responsive layouts. The header and hero use the Devdas74 GitHub profile avatar as the identity image. Motion respects `prefers-reduced-motion`.

## UI auditor

The UI auditor runs the static site in Chromium using Playwright. It checks homepage rendering, responsive overflow, mobile navigation behavior, in-page links, external-link safety, project descriptions, Updates navigation, release-feed success/failure states and WCAG 2.1 A/AA accessibility with axe-core.

The standard audit runs on pushes to `Development` and can also be started manually from GitHub Actions. Full-page mobile and desktop screenshots are optional: use the workflow's **Capture visual baselines** input when manually dispatching. Screenshots and failure diagnostics are uploaded as a seven-day artifact. The auditor reports regressions; it does not rewrite website source automatically.

### Run locally

From `tests/ui/`:

```sh
npm install
npx playwright install chromium
npm test
```

To capture visual-review screenshots locally:

```sh
CAPTURE_VISUAL_BASELINES=true npm test
```

## Publishing

The public GitHub Pages site is https://devdas74.github.io/. The publishing source is the `Development` branch at the repository root. The `Stable` branch is not used for website implementation.

## Project updates

The homepage Updates section is reserved for meaningful releases and milestones, not repeated product descriptions or a feed of every commit. LiveStagix's current release is also shown compactly on its project card. LiveStagix release metadata is read from the public `https://raw.githubusercontent.com/LiveStagix/livestagix.github.io/main/release.json` feed. The page validates the release URL before using it and retains a direct official releases link if the feed is unavailable. No GitHub token or private repository data is exposed in browser code. FriendCheck information is editorial and should be refreshed when meaningful product milestones are ready to announce.

## Sitemap and IndexNow

- `sitemap_index.xml` is the central sitemap index for Devdas74, FriendCheck and LiveStagix. Each website retains and serves its own sitemap.
- `robots.txt` points crawlers to the central sitemap index.
- `scripts/indexnow.py` submits only canonical `https://devdas74.com` URLs. It verifies the public key file before notifying IndexNow and selects the homepage when its HTML or shared assets change.
- `.github/workflows/indexnow.yml` runs on relevant pushes to `Development` and supports a manual submission of existing sitemap URLs.
- `tests/test_indexnow.py` covers URL selection, domain restrictions and empty submissions. `tests/test_sitemap_index.py` validates the central sitemap structure and robots reference.
- IndexNow acceptance (HTTP 200 or 202) confirms notification receipt, not search-engine indexing. Google sitemap discovery remains a separate Search Console task.
