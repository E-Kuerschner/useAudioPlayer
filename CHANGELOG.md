# Change Log

All notable changes made to this project from v3.0.0 and up will be documented in this file. This project uses semver standards.

## 5.0.0 (unreleased)

Version 5 replaces howler.js with a purpose-built engine on the native Web Audio API.
The package now has **zero runtime dependencies**. The hook's state and controls are unchanged.

**Upgrading:** read the [migration guide](https://e-kuerschner.github.io/useAudioPlayer/docs/migrating-to-v5) and run
`npx react-use-audio-player migrate src` to update your code automatically.

### Breaking 💣

- `howler` is no longer a dependency. The `player` escape hatch is now an `AudioSound` instead of a `Howl`
  - modern API: getters (`state`, `isPlaying`, `position`, `volume`, ...) and methods (`play`, `seek`, `setVolume`, `setLoop`, ...) instead of Howler's overloaded getter/setter methods
  - `on`/`once`/`off` still work; `on`/`once` return an unsubscribe function, and listeners receive useful values (e.g. `seek` receives the position, `loaderror` receives an `AudioError`) instead of Howler sound ids
- Published as ES modules only; the CommonJS build is gone. `import` with a current bundler is unaffected. `require()` needs Node 20.19+ or 22.12+, which also applies to CommonJS bundles that leave the package external
- webpack 4 needs Babel to compile the package, because it can't parse ES2020 syntax. The migration guide has the config
- Built for ES2020 (previously ES6)
- After a load error the player reports `isUnloaded: true` instead of being stuck in `isLoading: true`
- When autoplay is blocked by the browser, streamed playback is deferred until the user's first interaction (matching Web Audio) rather than setting `error`

### New Features 🚀

- `npx react-use-audio-player migrate <paths>` codemod for upgrading from v4 (requires `typescript` in your project)
- Documentation site with guides, API reference and a migration guide
- Streamed audio (`stream: true`) now plays through the Web Audio graph too, so volume, mute and fades use the same sample-accurate gain automation as decoded audio. Servers without CORS headers fall back to direct playback
- Changes made through `player` are always broadcast, so the hook's state can no longer desynchronize
- Streamed audio paused or resumed outside the app (OS media controls, headphones unplugged) now updates `isPlaying`
- Controls returned from the hook have stable identities across renders
- Decoded audio is shared and reference counted; pending downloads are aborted when no longer needed
- Fades continue (instead of being cancelled) while muted
- Extension-less sources (such as stream URLs) no longer require `format`
- `AudioError`, `AudioSound` and related types are exported

### Deprecations

- The `html5` load option is renamed `stream`. `html5` still works as an alias

### Fixes 🐛

- The package is marked `"use client"`, so `AudioPlayerProvider` can be used in React Server Components such as a Next.js App Router layout (previously the build failed with `createContext is not a function`)
- `cleanup()` resets the state, as documented
- Controls used while the audio is still loading (`play`, `pause`, `seek`, `setVolume`, ...) are no longer lost
- With `html5`, a volume set while muted is kept after unmuting, and muting one player no longer silences players created later
- Unloading one player no longer removes event listeners belonging to another player sharing the same src
- Components only rerender when the snapshot actually changes

### Other

- Acceptance tests in `test/acceptance` run against both the published v4 package and v5, checking the actual sound output
- Cypress integration tests replaced with Vitest browser-mode tests run in headless Chromium (`yarn workspace react-use-audio-player test`)

## 4.0.2 (2025-03-16)

### Fixes 🐛

- Fixes issue [#166](https://github.com/E-Kuerschner/useAudioPlayer/issues/166) in which the hook can get stuck in a loading state after seeking on an audio resource loaded via HTML5 audio elements 
- Fixes issue [#105](https://github.com/E-Kuerschner/useAudioPlayer/issues/105) in which seeking on streaming audio would cause an error

### Other

- Add page for debugging to the showcase demo app

## 4.0.1 (2025-03-02)

### Fixes 🐛

- Fixes an issue where while using the optional arguments of `useAudioPlayer`, the audio could be left stuck in an unloaded state due to React StrictMode
- Stabilizes the hook state during hydration to better support server-side rendered frameworks

### Other

- Add new `remix-app` example to the demos folder. To run: `yarn workspace remix-app start`

## 4.0.0 (2025-02-25)

Version 4.0 marks a big shift for the react-use-audio-player package.
In this version, we've adopted a modern version of React, 
rewritten the internals to align with the best practices of modern React and pivoted away from an over-reliance on global state.

### Breaking 💣

- Bump React peer dependency version. The min React version is now >= 18.0.0
- Delete deprecated `useGlobalAudioPlayer`. Consumers must migrate to `useAudioPlayerContext`
- Rename several `AudioPlayer` state properties for consistency
  - `playing` => `isPlaying`
  - `muted` => `isMuted`
  - `paused` => `isPaused`
  - `stopped` => `isStopped`
  - `looping` => `isLooping`

### New Features 🚀

- `npx react-use-audio-player migrate <paths>` codemod for upgrading from v4 (requires `typescript` in your project)
- Documentation site with guides, API reference and a migration guide
- Streamed audio (`stream: true`) now plays through the Web Audio graph too, so volume, mute and fades use the same sample-accurate gain automation as decoded audio. Servers without CORS headers fall back to direct playback
- New properties and methods on `AudioPlayer`
  - `isUnloaded`
  - explicit `loopOn`, `loopOff` functions
  - explicit `mute`, `unmute` functions
  - escape hatch for accessing underlying Howl object via `player`
  - toggle functions for certain states: `toggleLoop`, `toggleMute`, `togglePlayPause`
- New optional arguments for useAudioPlayer to declaratively load audio

### Fixes 🐛

- https://github.com/E-Kuerschner/useAudioPlayer/issues/141
- https://github.com/E-Kuerschner/useAudioPlayer/issues/107

---

## 3.1.0 (2025-02-21)

### New Features

- deprecates `useGlobalAudioPlayer` in favor of new additions
- exports new component: `AudioPlayerProvider` and companion hook: `useAudioPlayerContext`
  - See GitHub [Discussion](https://github.com/E-Kuerschner/useAudioPlayer/discussions/157)

---

## 3.0.2 (2025-01-05)

### Fixes

- Repair broken file extensions in package.json exports

---

## 3.0.1 (2025-01-05)

### Fixes

- Update bundled README
- Cleanup yarn config

---

## 3.0.0 (2025-01-05)

This set of changes is intened to be non-breaking, but due to using a different bundler (tsup) I decided to release this as a major version as the exported files from the package have technically changed. 
Please report any issue using this new version.

### Refactors

- Replace unmaintained TSDX with modern tsup
- modernize project with monorepo setup for package and demo apps
- upgrade yarn to modern version
- modernize package.json (using exports key)
- switch to GH Actions instead of Circle CI
