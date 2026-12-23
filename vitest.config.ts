import { defineConfig } from "vitest/config"
import { playwright } from "@vitest/browser-playwright"

export default defineConfig({
    optimizeDeps: {
        include: ["react", "react-dom/client", "react/jsx-dev-runtime"]
    },
    test: {
        testTimeout: 15000,
        projects: [
            {
                // the library runs in a real browser so actual Web Audio and media elements are exercised
                extends: true,
                test: {
                    name: "browser",
                    include: ["test/**/*.test.{ts,tsx}"],
                    exclude: ["test/autoplay.test.ts", "test/cli/**", "test/ssr/**"],
                    browser: {
                        enabled: true,
                        headless: true,
                        provider: playwright(),
                        instances: [{ browser: "chromium" }]
                    }
                }
            },
            {
                // the browser remembers clicks from earlier test files, so this needs a browser of its own
                extends: true,
                test: {
                    name: "browser-autoplay",
                    include: ["test/autoplay.test.ts"],
                    browser: {
                        enabled: true,
                        headless: true,
                        provider: playwright(),
                        instances: [{ browser: "chromium" }]
                    }
                }
            },
            {
                // the migration codemod CLI, and server rendering (no browser globals)
                extends: true,
                test: {
                    name: "node",
                    include: ["test/cli/**/*.test.ts", "test/ssr/**/*.test.tsx"],
                    environment: "node"
                }
            }
        ]
    }
})
