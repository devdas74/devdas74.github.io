# Devdas74

The central home for projects developed under the Devdas74 independent developer identity.

## Projects

- **FriendCheck** — a web product focused on friendship, reflection and understanding.
- **LiveStagix** — Android live wallpapers and visual effects.

## Website structure

- `index.html` — homepage content and semantic page structure.
- `styles.css` — shared visual system, responsive layouts and component styling.
- `script.js` — progressive enhancements for mobile navigation and the current year.
- `tests/ui/` — Playwright browser-audit suite and pinned test dependencies.
- `.github/workflows/ui-audit.yml` — browser, responsive, interaction and accessibility audit workflow.

## Design system

The site uses a single CSS token layer in `:root` for colors, typography, spacing, radii and shared effects. Reuse existing component classes and tokens when adding pages. Add isolated component/page styling only when a real design requirement calls for it.

The visual direction is modern sci-fi: dark surfaces, restrained cyan/violet accents, subtle orbital geometry and responsive layouts. The header and hero use the Devdas74 GitHub profile avatar as the identity image. Motion respects `prefers-reduced-motion`.

## UI auditor

The UI auditor runs the static site in Chromium using Playwright. It checks homepage rendering, responsive overflow, mobile navigation behavior, in-page links, external-link safety and WCAG 2.1 A/AA accessibility with axe-core.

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
