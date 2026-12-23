# Contributing

Thanks for your interest! Please open an issue or feature request on GitHub first. As a sole maintainer I can't always
respond quickly, but I'm happy to review and discuss pull requests.

## Repository layout

The repository root is the `react-use-audio-player` package. The project website lives in `site/`, a Yarn workspace.

| Path | What it is |
| --- | --- |
| `src/` | The library: hooks, store and the audio engine (`src/engine`) |
| `src/cli/` | The `npx react-use-audio-player migrate` codemod |
| `test/` | Tests (see below) |
| `site/` | The website: documentation (`site/src/docs/content`, MDX) and interactive demos |

## Setup

Use the Node version in `.nvmrc` ([nvm](https://github.com/nvm-sh/nvm) makes this easy) and Yarn via Corepack:

```bash
nvm use
corepack enable
yarn install
```

## Common tasks

| Command | Does |
| --- | --- |
| `yarn build` | Builds the library and the CLI into `dist/` |
| `yarn build-watch` | Rebuilds on change |
| `yarn lint` | Type-checks the library and tests |
| `yarn lint-all` | Type-checks/lints the library and the site |
| `yarn test` | Runs every test |
| `yarn site` | Starts the website at http://localhost:5173. It uses the library's source directly, so library edits hot reload too |
| `yarn site:build` | Builds a static copy of the website into `site/dist` |

## Tests

Library tests run in a real browser (headless Chromium) with [Vitest browser mode](https://vitest.dev/guide/browser/),
so the actual Web Audio API and `<audio>` element are exercised. Server rendering and the codemod are tested in Node;
some of those tests use the built output, so build first:

```bash
yarn playwright install chromium   # first time only
yarn build
yarn test
```

### Acceptance tests

`test/acceptance` describes what users of the package can rely on, and checks the sound that reaches the speakers as well
as the hook's state. The same files run against two versions, as separate Vitest projects:

- **v4**: the published package, installed as `react-use-audio-player-v4`. Passing here proves the tests describe v4 correctly.
- **v5**: the code in `src/`. Passing here proves the behavior was kept.

This suite lives on its own branch as a one-time verification of the v5 rewrite. To repeat it, follow [Setup](#setup),
then run each side:

```bash
yarn playwright install chromium   # first time only
yarn vitest run --project 'acceptance-v4*'
yarn vitest run --project 'acceptance-v5*'
```

Where v5 is meant to differ, `changes.test.tsx` and `autoplay.test.tsx` state the expected result for each version.
Keep these in step with "Behavior changes" in the migration guide.

## Website

`site/` is deployed to GitHub Pages on every push to `main` by `.github/workflows/deploy-site.yml`.
Docs are MDX files in `site/src/docs/content`, registered in `site/src/docs/registry.ts`.
See `site/README.md` for how the site is put together.

## Releasing

```bash
yarn release
```

This builds and publishes to npm. Remember to update `CHANGELOG.md`, then push the commit and tags to GitHub.
