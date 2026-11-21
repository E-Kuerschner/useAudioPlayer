# showcase — the react-use-audio-player demo site

An interactive demo of the package, deployable as a static site.

- `yarn g:build-package` — build the package the demo consumes (once, or use `build-watch`)
- `yarn workspace showcase start` — local dev server
- `yarn workspace showcase build` — static site in `dist/`. Set `DEMO_BASE=/sub/path/` when hosting under a sub path

The UI is built only from shared components: `src/components/ui` (primitives), `src/components/site` (layout: `SiteShell`, `PageHeader`, `Panel`, `Field`, `CodeBlock`, `Callout`, `StateInspector`) and `src/components/audio` (`PlayerCard`, `TransportControls`, `SeekBar`, `VolumeControl`, `RateControl`, `TrackList`). Colors come from the tokens in `index.css` (light and dark). Demos are registered in `src/demos/registry.ts`, which drives the navigation and home page.

Routing uses `HashRouter`, so any static host works without SPA fallback configuration.
Pushing to `main` deploys it to GitHub Pages via `.github/workflows/deploy-demo.yml`
(one-time setup: repository Settings → Pages → Source: "GitHub Actions").
