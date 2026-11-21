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
                    exclude: ["test/cli/**"],
                    browser: {
                        enabled: true,
                        headless: true,
                        provider: playwright(),
                        instances: [{ browser: "chromium" }]
                    }
                }
            },
            {
                // the migration codemod is a Node CLI
                extends: true,
                test: {
                    name: "node",
                    include: ["test/cli/**/*.test.ts"],
                    environment: "node"
                }
            }
        ]
    }
})
