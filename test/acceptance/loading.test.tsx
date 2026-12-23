import { afterEach, beforeAll, describe, expect, inject, it, vi } from "vitest"

import {
    MODES,
    PLAYING,
    STOPPED,
    audibleTones,
    audioUrl,
    grantUserActivation,
    renderPlayer,
    scale,
    sleep,
    status
} from "./harness"

beforeAll(grantUserActivation)
afterEach(() => void vi.restoreAllMocks())

it("starts out unloaded, with controls that are safe to call", async () => {
    const player = await renderPlayer()
    await player.do((p) => {
        p.play()
        p.pause()
        p.togglePlayPause()
        p.stop()
        p.seek(1)
        p.setVolume(0.5)
        p.setRate(2)
        p.fade(0, 1, 100)
        p.toggleMute()
        p.toggleLoop()
        p.cleanup()
    })
    expect(player.now).toMatchObject({
        isUnloaded: true,
        isLoading: false,
        isReady: false,
        isPlaying: false,
        isPaused: false,
        isStopped: false,
        isLooping: false,
        isMuted: false,
        duration: 0,
        volume: 1,
        rate: 1,
        error: undefined,
        src: null,
        player: null
    })
    expect(player.now.getPosition()).toBe(0)
})

describe.each(MODES)("loading with $mode", ({ html5 }) => {
    it("goes from loading to ready and reports the duration", async () => {
        const onload = vi.fn()
        const src = audioUrl([[400, 2]], { delay: 300 })
        const player = await renderPlayer()
        await player.load(src, { html5, onload })
        expect(player.now).toMatchObject({
            isUnloaded: false,
            isLoading: true,
            isReady: false,
            duration: 0,
            src
        })
        expect(onload).not.toHaveBeenCalled()

        await expect.poll(() => player.now.isReady).toBe(true)
        expect(player.now.isLoading).toBe(false)
        expect(player.now.duration).toBeCloseTo(2, 1)
        expect(onload).toHaveBeenCalledOnce()
    })

    it("replaces the current audio when another file is loaded", async () => {
        const onend = vi.fn()
        const player = await renderPlayer()
        await player.playing(audioUrl([[400, 1.5]]), { html5, onend })

        const next = audioUrl([[1100, 4]])
        await player.load(next, { html5, autoplay: true })
        await expect.poll(audibleTones).toEqual([1100])
        expect(player.now.src).toBe(next)
        expect(status(player)).toEqual(PLAYING)

        // the replaced file's callbacks are gone too
        await sleep(1700)
        expect(onend).not.toHaveBeenCalled()
        expect(audibleTones()).toEqual([1100])
    })

    it("only plays the last file when switching quickly", async () => {
        const player = await renderPlayer()
        await player.do((p) => {
            const options = { html5, autoplay: true }
            p.load(audioUrl([[400, 4]], { delay: 200 }), options)
            p.load(audioUrl([[800, 4]], { delay: 100 }), options)
            p.load(audioUrl([[1100, 4]]), options)
        })
        await expect.poll(audibleTones).toEqual([1100])
        await sleep(500)
        expect(audibleTones()).toEqual([1100])
    })

    it("can load the same file again", async () => {
        const src = scale()
        const player = await renderPlayer()
        await player.playing(src, { html5 })
        await player.ready(src, { html5 })
        expect(status(player)).toEqual(STOPPED)
        await player.do((p) => p.play())
        await expect.poll(audibleTones).toEqual([400])
    })

    it("reports a missing file and recovers with the next one", async () => {
        const consoleError = vi
            .spyOn(console, "error")
            .mockImplementation(() => {})
        const onload = vi.fn()
        const player = await renderPlayer()
        await player.load("/test-audio/missing.wav", { html5, onload })
        await expect
            .poll(() => player.now.error)
            .toBe("Failed to load audio source")
        expect(player.now.isReady).toBe(false)
        expect(player.now.isPlaying).toBe(false)
        expect(onload).not.toHaveBeenCalled()
        expect(consoleError).toHaveBeenCalled()

        await player.playing(scale(), { html5 })
        expect(player.now.error).toBeUndefined()
        expect(audibleTones()).toEqual([400])
    })

    it("plays URLs without an extension when given a format", async () => {
        const player = await renderPlayer()
        await player.playing(audioUrl([[400, 2]], { extension: "" }), {
            html5,
            format: "wav"
        })
        expect(audibleTones()).toEqual([400])
    })

    it("plays files from servers that send no CORS headers", async () => {
        const player = await renderPlayer()
        await player.load(
            audioUrl([[400, 4]], { origin: inject("crossOriginServer") }),
            { html5, autoplay: true }
        )
        await expect.poll(() => player.now.isPlaying).toBe(true)
        // browsers hide this audio from the page, so a moving playhead is the best available evidence
        await expect.poll(() => player.now.getPosition()).toBeGreaterThan(0.3)
        expect(player.now.duration).toBeCloseTo(4, 1)
        expect(player.now.error).toBeUndefined()
    })

    it("cleanup silences and releases the audio, and another file can be loaded", async () => {
        const player = await renderPlayer()
        await player.playing(scale(), { html5 })
        await player.do((p) => p.cleanup())
        await expect.poll(audibleTones).toEqual([])
        expect(player.now.getPosition()).toBe(0)

        await player.playing(audioUrl([[1100, 2]]), { html5 })
        expect(audibleTones()).toEqual([1100])
    })
})

describe("live streams", () => {
    it("plays, reports an infinite duration and ignores seeking", async () => {
        const player = await renderPlayer()
        await player.load("/test-audio/live", {
            html5: true,
            format: "wav",
            autoplay: true
        })
        await expect.poll(audibleTones).toEqual([400])
        expect(player.now.duration).toBe(Infinity)

        const before = player.now.getPosition()
        await player.do((p) => p.seek(100))
        await sleep(300)
        expect(player.now.getPosition()).toBeGreaterThan(before)
        expect(player.now.getPosition()).toBeLessThan(50)
        expect(status(player)).toEqual(PLAYING)
        expect(audibleTones()).toEqual([400])
    })

    it("pauses and resumes", async () => {
        const player = await renderPlayer()
        await player.load("/test-audio/live", {
            html5: true,
            format: "wav",
            autoplay: true
        })
        await expect.poll(audibleTones).toEqual([400])
        await player.do((p) => p.pause())
        await expect.poll(audibleTones).toEqual([])
        expect(player.now.isPlaying).toBe(false)
        await player.do((p) => p.play())
        await expect.poll(audibleTones).toEqual([400])
        expect(player.now.isPlaying).toBe(true)
    })
})
