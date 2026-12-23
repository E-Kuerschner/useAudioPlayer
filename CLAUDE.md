# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This repository is the `react-use-audio-player` package, a React hook library for building custom audio playback controls. The package ships its own dependency-free audio engine built on the Web Audio API (decoded buffers by default, or progressive streaming via a media element routed into the same Web Audio graph) and provides React state synchronization with audio playback.

The repository root is the package itself. The project website (docs + demos) lives in `site/`, the only Yarn workspace.

## Development Environment Setup

1. Use Node.js version specified in `.nvmrc` (v22.12.0)
2. Enable corepack: `corepack enable`
3. Install dependencies: `yarn install` (installs the library and `site/`)
4. First time only, for tests: `yarn playwright install chromium`

## Common Commands

Run everything from the repository root:

- `yarn build` / `yarn build-watch` - Build the library and the CLI into `dist/`
- `yarn lint` - TypeScript type checking of the library and tests (no ESLint, just `tsc`)
- `yarn lint-all` - Lint the library and the site (also the pre-commit hook)
- `yarn test` - All tests. Browser project: Vitest browser mode + Playwright Chromium. Node project: codemod and server rendering. Some Node tests use `dist/`, so build first
- `yarn site` - Website dev server; uses the library source directly, so library edits hot reload
- `yarn site:build` - Build the static website into `site/dist`
- `yarn release` - Publish to npm (`prepack` builds first)

## Website

- `site/` is the project website (docs + interactive demos), deployed to GitHub Pages by `.github/workflows/deploy-site.yml`
- Docs are MDX pages in `site/src/docs/content`, registered in `site/src/docs/registry.ts` (drives the sidebar and prev/next links)
- Demos are in `site/src/demos`, registered in `site/src/demos/registry.ts`
- The README is published to npm and is intentionally short; keep detailed documentation on the site
- Contributor setup lives in `CONTRIBUTING.md`

## Architecture

### Core Package Architecture

The package source has a simple but effective architecture:

- **`src/index.ts`** - Main export file
- **`src/useAudioPlayer.ts`** - Primary hook implementation
- **`src/AudioPlayerProvider.tsx`** - Context provider for shared audio instances
- **`src/AudioStore.ts`** - Bridges an `AudioSound` to React's `useSyncExternalStore` (immutable `Snapshot`)
- **`src/soundCache.ts`** - Dedupes `AudioSound` instances by src (StrictMode safety)
- **`src/types.ts`** - Public TypeScript types
- **`src/engine/`** - The audio engine
  - `AudioSound.ts` - Facade exposed as the `player` escape hatch; owns load lifecycle, deferred play/seek, fades and typed events
  - `PlaybackEngine.ts` - Strategy interface + delegate; implemented by `BufferSourceEngine.ts` (decoded buffers) and `MediaElementEngine.ts` (`stream: true`), chosen by `createPlaybackEngine.ts`; both feed `OutputChain.ts` (volume/mute gain nodes)
  - `AudioContextManager.ts` / `UserGestureObserver.ts` - Shared lazy `AudioContext` and autoplay unlock on user gesture
  - `AudioBufferRegistry.ts` - Ref-counted cache of decoded buffers
  - `PlayheadClock.ts`, `LinearRamp.ts`, `EventEmitter.ts`, `codecs.ts` - Small single-purpose helpers
- **`src/cli/`** - `npx react-use-audio-player migrate` codemod (v4 -> v5). `transform.ts` is a pure function over the TypeScript AST (text edits, warnings); `migrate.ts` is the CLI. Uses the user's own `typescript` (optional peer dependency) so the package stays dependency free

### Key Design Patterns

1. **State Synchronization**: Uses React's `useSyncExternalStore` to sync audio state with React components
2. **Hook Variants**: Two main usage patterns:
   - `useAudioPlayer()` - Component-scoped audio instances
   - `useAudioPlayerContext()` - Shared audio instance via React Context
3. **Engine**: everything plays through Web Audio; `stream: true` (deprecated alias `html5`) switches the source from a decoded buffer to a progressive media element; escape hatch access to the underlying `AudioSound`
4. **Caching**: Audio resources are cached to prevent redundant loading

### Build System

- Uses `tsup` (`tsup.config.ts`) to build the library (ESM only, plus declarations) and the CLI (`dist/cli/migrate.js`, exposed as the package `bin`)
- TypeScript is used for type checking (not ESLint)
- Builds to `dist/` with source maps and minification

## Workspace Configuration

- Yarn 4 with `nodeLinker: node-modules`; the root package lists `site` as its only workspace
- `site` imports `react-use-audio-player` from the library source via an alias (`site/vite.config.ts`) and a matching TypeScript path (`site/tsconfig.app.json`). Yarn's node-modules linker cannot link the root workspace into a child workspace, so there is no package dependency
- Pre-commit hook (husky) runs `yarn lint-all`

## Package Dependencies

- **Runtime**: none; `react` is a peer dependency
- **Build**: `tsup`, `typescript`
- **Testing**: `vitest` browser mode with `@vitest/browser-playwright` and `vitest-browser-react` (tests in `test/`)

## Development Notes

- The package is side-effect free (`"sideEffects": false`)
- Supports React 18+ as peer dependency
- Built for ES2020+ environments
