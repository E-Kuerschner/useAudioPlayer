import { defineConfig } from "vitest/config"
import { playwright } from "@vitest/browser-playwright"

export default defineConfig({
    optimizeDeps: {
        include: ["react", "react-dom/client", "react/jsx-dev-runtime"]
    },
    test: {
        include: ["test/**/*.test.{ts,tsx}"],
        testTimeout: 15000,
        browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }]
        }
    }
})
