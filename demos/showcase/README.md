# showcase — the react-use-audio-player demo site

An interactive demo of the package, deployable as a static site.

- `yarn g:build-package` — build the package the demo consumes (once, or use `build-watch`)
- `yarn workspace showcase start` — local dev server
- `yarn workspace showcase build` — static site in `dist/`. Set `DEMO_BASE=/sub/path/` when hosting under a sub path

Routing uses `HashRouter`, so any static host works without SPA fallback configuration.
Pushing to `main` deploys it to GitHub Pages via `.github/workflows/deploy-demo.yml`
(one-time setup: repository Settings → Pages → Source: "GitHub Actions").
