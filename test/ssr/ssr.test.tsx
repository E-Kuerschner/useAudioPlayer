import { readFile } from "node:fs/promises"
import path from "node:path"
import { renderToString } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import {
    AudioPlayerProvider,
    useAudioPlayer,
    useAudioPlayerContext
} from "../../src"
import { HydrationApp, SERVER_HTML } from "./HydrationApp"

/** Runs in Node, where there is no window, document, AudioContext or Audio */
describe("server rendering", () => {
    it("has no browser globals in this environment", () => {
        expect(typeof window).toBe("undefined")
        expect(typeof document).toBe("undefined")
    })

    it("renders a player with a src using default state, without loading audio", () => {
        const fetchSpy = vi.spyOn(globalThis, "fetch")

        function Player() {
            const { isUnloaded, isReady, isPlaying, src, duration } = useAudioPlayer("/song.mp3", { autoplay: true })
            return <p>{JSON.stringify({ isUnloaded, isReady, isPlaying, src, duration })}</p>
        }

        const html = renderToString(<Player />)
        expect(html).toContain(
            JSON.stringify({ isUnloaded: true, isReady: false, isPlaying: false, src: "/song.mp3", duration: 0 })
                .replaceAll('"', "&quot;")
        )
        expect(fetchSpy).not.toHaveBeenCalled()
        fetchSpy.mockRestore()
    })

    it("renders the provider and context consumers", () => {
        function Status() {
            const { isUnloaded, load } = useAudioPlayerContext()
            return <p>{`unloaded:${isUnloaded} canLoad:${typeof load === "function"}`}</p>
        }

        const html = renderToString(
            <AudioPlayerProvider>
                <Status />
            </AudioPlayerProvider>
        )
        expect(html).toContain("unloaded:true canLoad:true")
    })

    it("produces the markup the hydration test hydrates", () => {
        expect(renderToString(<HydrationApp src="/song.wav" />)).toBe(SERVER_HTML)
    })

    it("marks the built bundles as client code for React Server Components", async () => {
        for (const file of ["index.js", "index.cjs"]) {
            const code = await readFile(path.resolve(__dirname, "../../dist", file), "utf8")
            expect(code.startsWith('"use client";'), file).toBe(true)
        }
    })
})
