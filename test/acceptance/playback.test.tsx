import { beforeAll, describe, expect, it, vi } from "vitest"

import {
    MODES,
    PAUSED,
    PLAYING,
    STOPPED,
    audibleTones,
    audioUrl,
    expectToHearNow,
    grantUserActivation,
    loudness,
    renderPlayer,
    scale,
    sleep,
    status
} from "./harness"

beforeAll(grantUserActivation)

describe.each(MODES)("playback with $mode", ({ html5 }) => {
    it("stays silent until play is called, then can be heard", async () => {
        const player = await renderPlayer()
        await player.ready(scale(), { html5 })
        await sleep(200)
        expect(audibleTones()).toEqual([])
        expect(status(player)).toEqual(STOPPED)

        await player.do((p) => p.play())
        await expect.poll(audibleTones).toEqual([400])
        expect(status(player)).toEqual(PLAYING)
        await expect.poll(() => player.now.getPosition()).toBeGreaterThan(0.2)
    })

    it("autoplays", async () => {
        const player = await renderPlayer()
        await player.load(scale(), { html5, autoplay: true })
        await expect.poll(audibleTones).toEqual([400])
        expect(status(player)).toEqual(PLAYING)
    })

    it("pauses, keeps its place and resumes from there", async () => {
        const player = await renderPlayer()
        await player.playing(scale(), { html5 })
        await player.do((p) => p.seek(2.1))
        await expectToHearNow(1600)

        await player.do((p) => p.pause())
        expect(status(player)).toEqual(PAUSED)
        await expect.poll(audibleTones).toEqual([])
        const pausedAt = player.now.getPosition()
        expect(pausedAt).toBeGreaterThan(2)
        await sleep(300)
        expect(player.now.getPosition()).toBeCloseTo(pausedAt, 1)

        await player.do((p) => p.play())
        await expectToHearNow(1600)
        expect(status(player)).toEqual(PLAYING)
        expect(player.now.getPosition()).toBeGreaterThanOrEqual(pausedAt)
    })

    it("toggles between playing and paused", async () => {
        const player = await renderPlayer()
        await player.ready(scale(), { html5 })

        await player.do((p) => p.togglePlayPause())
        await expect.poll(audibleTones).toEqual([400])
        expect(status(player)).toEqual(PLAYING)

        await player.do((p) => p.togglePlayPause())
        await expect.poll(audibleTones).toEqual([])
        expect(status(player)).toEqual(PAUSED)
    })

    it("stops, and plays from the beginning afterwards", async () => {
        const player = await renderPlayer()
        await player.playing(scale(), { html5 })
        await expect.poll(audibleTones).toEqual([800])

        await player.do((p) => p.stop())
        await expect.poll(audibleTones).toEqual([])
        expect(status(player)).toEqual(STOPPED)
        expect(player.now.getPosition()).toBe(0)

        await player.do((p) => p.play())
        await expect.poll(audibleTones).toEqual([400])
    })

    it("never layers the sound when play is called repeatedly", async () => {
        const onplay = vi.fn()
        const player = await renderPlayer()
        await player.playing(audioUrl([[400, 4]]), { html5, onplay })
        await player.do((p) => {
            p.play()
            p.play()
        })
        await sleep(300)
        expect(loudness(400)).toBeCloseTo(1, 1)
        expect(onplay).toHaveBeenCalledOnce()
    })

    it("seeks while playing", async () => {
        const player = await renderPlayer()
        await player.playing(scale(), { html5 })

        await player.do((p) => p.seek(3.1))
        await expectToHearNow(3200)
        expect(player.now.isPlaying).toBe(true)
        expect(player.now.getPosition()).toBeGreaterThanOrEqual(3)

        await player.do((p) => p.seek(0.1))
        await expectToHearNow(400)
    })

    it("seeks while paused without making a sound", async () => {
        const player = await renderPlayer()
        await player.ready(scale(), { html5 })

        await player.do((p) => p.seek(2.1))
        await sleep(200)
        expect(audibleTones()).toEqual([])
        expect(status(player)).toEqual(PAUSED)
        expect(player.now.getPosition()).toBeCloseTo(2.1, 1)

        await player.do((p) => p.play())
        await expectToHearNow(1600)
    })

    it("ends, reports it once and can be replayed", async () => {
        const onend = vi.fn()
        const player = await renderPlayer()
        await player.playing(audioUrl([[400, 0.6]]), { html5, onend })

        await expect.poll(() => onend.mock.calls.length).toBe(1)
        await expect.poll(audibleTones).toEqual([])
        expect(status(player)).toEqual(STOPPED)
        expect(player.now.isReady).toBe(true)
        expect(player.now.getPosition()).toBe(0)

        await player.do((p) => p.play())
        await expect.poll(audibleTones).toEqual([400])
        await expect.poll(() => onend.mock.calls.length).toBe(2)
    })

    it("loops until looping is turned off", async () => {
        const onend = vi.fn()
        const player = await renderPlayer()
        await player.load(
            audioUrl([
                [400, 0.4],
                [800, 0.4]
            ]),
            { html5, autoplay: true, loop: true, onend }
        )
        // hearing the start again after the end is what looping means
        for (const tone of [400, 800, 400, 800, 400]) {
            await expect.poll(audibleTones, { interval: 20 }).toEqual([tone])
        }
        expect(onend.mock.calls.length).toBeGreaterThanOrEqual(2)
        expect(player.now.isPlaying).toBe(true)

        await player.do((p) => p.loopOff())
        await expect.poll(() => player.now.isPlaying).toBe(false)
        expect(status(player)).toEqual(STOPPED)
        await expect.poll(audibleTones).toEqual([])
    })

    it("starts looping when turned on during playback", async () => {
        const onend = vi.fn()
        const player = await renderPlayer()
        await player.playing(audioUrl([[400, 0.8]]), { html5, onend })
        await player.do((p) => p.toggleLoop())
        expect(player.now.isLooping).toBe(true)

        await expect.poll(() => onend.mock.calls.length).toBeGreaterThan(1)
        await expect.poll(audibleTones).toEqual([400])
        expect(player.now.isPlaying).toBe(true)
    })

    it("calls the lifecycle callbacks in order", async () => {
        const calls: string[] = []
        const log = (name: string) => () => void calls.push(name)
        const player = await renderPlayer()
        await player.playing(audioUrl([[400, 1]]), {
            html5,
            onload: log("load"),
            onplay: log("play"),
            onpause: log("pause"),
            onstop: log("stop"),
            onend: log("end")
        })
        await player.do((p) => p.pause())
        await player.do((p) => p.play())
        await expect.poll(() => player.now.isPlaying).toBe(true)
        await player.do((p) => p.stop())
        await player.do((p) => p.play())
        await expect.poll(() => calls.includes("end")).toBe(true)

        expect(calls).toEqual([
            "load",
            "play",
            "pause",
            "play",
            "stop",
            "play",
            "end"
        ])
    })
})
