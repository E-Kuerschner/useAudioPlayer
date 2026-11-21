import path from "path"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

// https://vite.dev/config/
export default defineConfig({
    // set DEMO_BASE when hosting under a sub path, e.g. DEMO_BASE=/useAudioPlayer/ for GitHub Pages
    base: process.env.DEMO_BASE ?? "/",
    plugins: [react()],
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src")
        }
    }
})
