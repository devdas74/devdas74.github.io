# Devdas74

The central home for projects developed under the Devdas74 independent developer identity.

## Projects

- **FriendCheck** — a web product focused on friendship, reflection and understanding.
- **LiveStagix** — Android live wallpapers and visual effects.

## Website structure

- `index.html` — homepage content and semantic page structure.
- `styles.css` — shared visual system, responsive layouts and component styling.
- `script.js` — small progressive enhancements (mobile navigation and current year).

## Design system

The site uses a single CSS token layer in `:root` for colors, typography, spacing, radii and shared effects. Reuse the existing component classes and tokens when adding pages. Add isolated component/page styling only when a real design requirement calls for it.

The visual direction is modern sci-fi: dark surfaces, restrained cyan/violet accents, subtle orbital geometry and responsive layouts. Motion respects `prefers-reduced-motion`.

## Local preview

Open `index.html` in a browser. No build step, package manager or external runtime dependency is required.

## GitHub Pages

The intended public URL is https://devdas74.github.io/. Enable GitHub Pages in repository Settings → Pages and select the `Development` branch with `/ (root)` as the publishing source when ready. Publishing is not considered complete until GitHub Pages reports a successful deployment.

A custom domain is optional and is not required for the GitHub Pages URL.
