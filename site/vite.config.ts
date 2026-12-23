import path from "path"
import { copyFile } from "fs/promises"
import { defineConfig, type Plugin } from "vite"
import react from "@vitejs/plugin-react"
import mdx from "@mdx-js/rollup"
import remarkGfm from "remark-gfm"
import rehypeSlug from "rehype-slug"
import rehypeShiki from "@shikijs/rehype"

/**
 * Static hosts like GitHub Pages serve 404.html for unknown paths.
 * Copying the app shell there lets deep links (e.g. /docs/streaming) load the SPA.
 */
const spaFallback = (): Plugin => ({
    name: "spa-fallback",
    apply: "build",
    async closeBundle() {
        const dist = path.resolve(__dirname, "dist")
        await copyFile(path.join(dist, "index.html"), path.join(dist, "404.html"))
    }
})

// https://vite.dev/config/
export default defineConfig({
    // set DEMO_BASE when hosting under a sub path, e.g. DEMO_BASE=/useAudioPlayer/ for GitHub Pages
    base: process.env.DEMO_BASE ?? "/",
    plugins: [
        {
            enforce: "pre",
            ...mdx({
                remarkPlugins: [remarkGfm],
                rehypePlugins: [
                    rehypeSlug,
                    [
                        rehypeShiki,
                        {
                            themes: { light: "github-light", dark: "github-dark" },
                            defaultColor: false
                        }
                    ]
                ]
            })
        },
        react({ include: /\.(mdx|ts|tsx)$/ }),
        spaFallback()
    ],
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
            // the site uses the library's source directly (the repo root), so edits hot reload
            "react-use-audio-player": path.resolve(__dirname, "../src/index.ts")
        },
        dedupe: ["react", "react-dom"]
    }
})
