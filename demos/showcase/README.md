# showcase — the react-use-audio-player website

Documentation and interactive demos for the package, deployable as a static site.

- `yarn g:build-package` — build the package the demo consumes (once, or use `build-watch`)
- `yarn workspace showcase start` — local dev server
- `yarn workspace showcase build` — static site in `dist/`. Set `DEMO_BASE=/sub/path/` when hosting under a sub path

The UI is built only from shared components: `src/components/ui` (primitives), `src/components/site` (layout: `SiteShell`, `PageHeader`, `Panel`, `Field`, `CodeBlock`, `Callout`, `StateInspector`) and `src/components/audio` (`PlayerCard`, `TransportControls`, `SeekBar`, `VolumeControl`, `RateControl`, `TrackList`). Colors come from the tokens in `index.css` (light and dark). Demos are registered in `src/demos/registry.ts`. Docs are MDX files in `src/docs/content`, registered in `src/docs/registry.ts`; code fences are highlighted at build time with Shiki, and MDX elements are mapped onto the design system in `src/docs/mdxComponents.tsx`.

Routing uses real paths. The build writes a copy of `index.html` to `404.html`, which GitHub Pages serves for deep links; on other static hosts, configure a fallback to `index.html`.
Pushing to `main` deploys it to GitHub Pages via `.github/workflows/deploy-demo.yml`
(one-time setup: repository Settings → Pages → Source: "GitHub Actions").
