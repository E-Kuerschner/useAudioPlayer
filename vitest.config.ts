import { fileURLToPath } from "node:url"
import { defineConfig, type TestProjectConfiguration } from "vitest/config"
import { playwright } from "@vitest/browser-playwright"

import { audioServer } from "./test/acceptance/audioServer"

const REACT_DEPS = ["react", "react-dom/client", "react/jsx-dev-runtime"]
const AUTOPLAY_TESTS = "test/acceptance/autoplay.test.tsx"
const SERVER_TESTS = "test/acceptance/server.test.tsx"

// the library runs in a real browser so actual Web Audio and media elements are exercised
// (a function because Vitest modifies the object, so projects cannot share it)
const chromium = () => ({
    enabled: true,
    headless: true,
    provider: playwright(),
    instances: [{ browser: "chromium" as const }]
})

/**
 * The acceptance suite runs unchanged against the published v4 package and this repository's source.
 * v4 passing proves the tests describe v4's behavior; v5 passing proves the behavior was kept.
 */
const acceptance = (
    libraryVersion: "v4" | "v5",
    library: string
): TestProjectConfiguration[] => {
    const name = `acceptance-${libraryVersion}`
    const resolve = {
        alias: [{ find: /^react-use-audio-player$/, replacement: library }]
    }

    const browserProject = (
        name: string,
        files: { include: string[]; exclude?: string[] }
    ): TestProjectConfiguration => ({
        extends: true,
        plugins: [audioServer()],
        resolve,
        optimizeDeps: {
            include: [
                ...REACT_DEPS,
                ...(libraryVersion === "v4" ? [library] : [])
            ]
        },
        test: {
            ...files,
            name,
            globalSetup: "test/acceptance/audioServer.ts",
            provide: { libraryVersion },
            expect: { poll: { timeout: 5000 } },
            browser: chromium()
        }
    })

    return [
        browserProject(name, {
            include: ["test/acceptance/*.test.tsx"],
            exclude: [AUTOPLAY_TESTS, SERVER_TESTS]
        }),
        // a browser of its own, for the same reason as `browser-autoplay` below
        browserProject(`${name}-autoplay`, { include: [AUTOPLAY_TESTS] }),
        {
            extends: true,
            resolve,
            test: {
                name: `${name}-server`,
                include: [SERVER_TESTS],
                environment: "node"
            }
        }
    ]
}

export default defineConfig({
    optimizeDeps: { include: REACT_DEPS },
    test: {
        testTimeout: 15000,
        projects: [
            {
                extends: true,
                test: {
                    name: "browser",
                    include: ["test/**/*.test.{ts,tsx}"],
                    exclude: [
                        "test/autoplay.test.ts",
                        "test/cli/**",
                        "test/ssr/**",
                        "test/acceptance/**"
                    ],
                    browser: chromium()
                }
            },
            {
                // the browser remembers clicks from earlier test files, so this needs a browser of its own
                extends: true,
                test: {
                    name: "browser-autoplay",
                    include: ["test/autoplay.test.ts"],
                    browser: chromium()
                }
            },
            {
                // the migration codemod CLI, and server rendering (no browser globals)
                extends: true,
                test: {
                    name: "node",
                    include: [
                        "test/cli/**/*.test.ts",
                        "test/ssr/**/*.test.tsx"
                    ],
                    environment: "node"
                }
            },
            ...acceptance("v4", "react-use-audio-player-v4"),
            ...acceptance(
                "v5",
                fileURLToPath(new URL("./src/index.ts", import.meta.url))
            )
        ]
    }
})
