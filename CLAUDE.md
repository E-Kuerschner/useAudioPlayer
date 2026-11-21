# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Yarn v4 monorepo for the `react-use-audio-player` package, a React hook library for building custom audio playback controls. The package ships its own dependency-free audio engine built on the Web Audio API (decoded buffers by default, or progressive streaming via a media element routed into the same Web Audio graph) and provides React state synchronization with audio playback.

## Development Environment Setup

1. Use Node.js version specified in `.nvmrc` (v22.12.0)
2. Enable corepack: `corepack enable`
3. Install dependencies: `yarn install`
4. The project uses Yarn v4 with workspaces enabled

## Common Commands

### Building and Development
- `yarn g:build-package` - Build the react-use-audio-player package from anywhere in the monorepo
- `yarn workspace react-use-audio-player build` - Build the main package directly
- `yarn workspace react-use-audio-player build-watch` - Build in watch mode
- `yarn workspace react-use-audio-player lint` - TypeScript type checking (no ESLint, just `tsc`)
- `yarn workspace react-use-audio-player test` - Browser tests (Vitest browser mode + Playwright Chromium). First run: `yarn workspace react-use-audio-player playwright install chromium`

### Linting and Quality
- `yarn lint-all` - Run lint across all workspaces
- `yarn constraints` - Enforce Yarn workspace constraints

### Demo Applications
- `yarn workspace showcase start` - Run the showcase demo
- `yarn workspace global-audio start` - Run the global audio demo
- `yarn workspace remix-app dev` - Run the Remix demo

### Docs and demo site
- `demos/showcase` is the project website (docs + demos), deployed to GitHub Pages by `.github/workflows/deploy-demo.yml`
- Docs are MDX pages in `demos/showcase/src/docs/content`, registered in `src/docs/registry.ts` (drives the sidebar and prev/next links)
- The package README is intentionally short and links to the site; keep detailed documentation on the site

### Release
- `yarn workspace react-use-audio-player release` - Publish the package to npm

## Architecture

### Monorepo Structure
- `packages/react-use-audio-player/` - Main package source
- `demos/` - Example applications showcasing the package
  - `showcase/` - Comprehensive demo with multiple use cases
  - `global-audio/` - Global audio context example
  - `remix-app/` - Remix framework integration example

### Core Package Architecture

The main package (`packages/react-use-audio-player/`) has a simple but effective architecture:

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

- Uses `tsup` (`tsup.config.ts`) to build the library (ESM/CJS + declarations) and the CLI (`dist/cli/migrate.js`, exposed as the package `bin`)
- TypeScript is used for type checking (not ESLint)
- Builds to `dist/` with source maps and minification

## Workspace Configuration

The monorepo enforces:
- Consistent dependency versions across workspaces (via yarn.config.cjs constraints)
- Workspace protocol usage for internal dependencies
- Pre-commit hooks run linting across all workspaces

## Package Dependencies

- **Runtime**: none; `react` is a peer dependency
- **Build**: `tsup`, `typescript`
- **Testing**: `vitest` browser mode with `@vitest/browser-playwright` and `vitest-browser-react` (tests in `packages/react-use-audio-player/test`)

## Development Notes

- The package is side-effect free (`"sideEffects": false`)
- Supports React 18+ as peer dependency
- Built for ES2020+ environments
- Uses modern Yarn features including constraints and workspace protocols