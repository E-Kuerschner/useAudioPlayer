import { defineConfig } from "tsup"

export default defineConfig([
    {
        // the library
        entry: ["src/index.ts"],
        format: ["esm", "cjs"],
        dts: true,
        sourcemap: true,
        minify: true,
        target: "es2020"
    },
    {
        // the `npx react-use-audio-player migrate` codemod
        entry: { migrate: "src/cli/migrate.ts" },
        outDir: "dist/cli",
        format: ["esm"],
        platform: "node",
        target: "node18",
        // resolved from the user's project at runtime, keeping the package dependency free
        external: ["typescript"],
        banner: { js: "#!/usr/bin/env node" }
    }
])
