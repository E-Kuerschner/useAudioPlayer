import { beforeAll, describe, expect, it } from "vitest"

import {
    MODES,
    audibleTones,
    audioUrl,
    grantUserActivation,
    loudness,
    renderPlayer,
    scale,
    sleep
} from "./harness"

beforeAll(grantUserActivation)

const tone = () => audioUrl([[400, 6]])

const expectLoudness = (volume: number) =>
    expect.poll(() => loudness(400)).toBeCloseTo(volume, 1)

describe.each(MODES)("sound settings with $mode", ({ html5 }) => {
    it("plays at the requested volume", async () => {
        const player = await renderPlayer()
        await player.playing(tone(), { html5, initialVolume: 0.3 })
        expect(player.now.volume).toBe(0.3)
        await expectLoudness(0.3)

        await player.do((p) => p.setVolume(0.8))
        expect(player.now.volume).toBe(0.8)
        await expectLoudness(0.8)

        await player.do((p) => p.setVolume(0))
        expect(player.now.volume).toBe(0)
        await expectLoudness(0)
    })

    it("remembers volume changes made while paused", async () => {
        const player = await renderPlayer()
        await player.ready(tone(), { html5 })
        await player.do((p) => p.setVolume(0.5))
        await player.do((p) => p.play())
        await expectLoudness(0.5)
    })

    it("mutes without pausing, and unmutes at the same volume", async () => {
        const player = await renderPlayer()
        await player.playing(tone(), { html5, initialVolume: 0.6 })

        await player.do((p) => p.mute())
        expect(player.now.isMuted).toBe(true)
        expect(player.now.volume).toBe(0.6)
        expect(player.now.isPlaying).toBe(true)
        await expectLoudness(0)

        await player.do((p) => p.unmute())
        expect(player.now.isMuted).toBe(false)
        await expectLoudness(0.6)

        await player.do((p) => p.toggleMute())
        expect(player.now.isMuted).toBe(true)
        await expectLoudness(0)
        await player.do((p) => p.toggleMute())
        await expectLoudness(0.6)
    })

    it("starts muted with initialMute", async () => {
        const player = await renderPlayer()
        await player.ready(tone(), { html5, initialMute: true })
        expect(player.now.isMuted).toBe(true)
        await player.do((p) => p.play())
        await expect.poll(() => player.now.getPosition()).toBeGreaterThan(0.3)
        expect(audibleTones()).toEqual([])

        await player.do((p) => p.unmute())
        await expectLoudness(1)
    })

    it("plays at the requested rate", async () => {
        const player = await renderPlayer()
        await player.playing(tone(), { html5, initialRate: 2 })
        expect(player.now.rate).toBe(2)
        expect(await playbackSpeed(player.now.getPosition)).toBeCloseTo(2, 0)

        await player.do((p) => p.setRate(0.5))
        expect(player.now.rate).toBe(0.5)
        expect(await playbackSpeed(player.now.getPosition)).toBeCloseTo(0.5, 0)
    })

    it("changes the pitch with the rate, or keeps it when streamed", async () => {
        const player = await renderPlayer()
        await player.playing(tone(), { html5, initialRate: 2 })
        await expect.poll(audibleTones).toEqual([html5 ? 400 : 800])
    })

    it("fades the volume and ends at the target", async () => {
        const player = await renderPlayer()
        await player.playing(tone(), { html5 })
        await expectLoudness(1)

        await player.do((p) => p.fade(1, 0, 1000))
        const heard: number[] = []
        const start = performance.now()
        while (performance.now() - start < 1000) {
            heard.push(loudness(400))
            await sleep(100)
        }
        const partway = heard.filter((level) => level > 0.15 && level < 0.85)
        expect(partway.length).toBeGreaterThanOrEqual(4)
        expect(partway).toEqual([...partway].sort((a, b) => b - a))

        await expect.poll(() => player.now.volume).toBe(0)
        await expectLoudness(0)
        expect(player.now.isPlaying).toBe(true)

        await player.do((p) => p.fade(0, 0.7, 300))
        await expect.poll(() => player.now.volume).toBe(0.7)
        await expectLoudness(0.7)
    })

    it("reports every looping control in the state", async () => {
        const player = await renderPlayer()
        await player.ready(tone(), { html5 })
        expect(player.now.isLooping).toBe(false)
        await player.do((p) => p.loopOn())
        expect(player.now.isLooping).toBe(true)
        await player.do((p) => p.toggleLoop())
        expect(player.now.isLooping).toBe(false)
        await player.do((p) => p.toggleLoop())
        expect(player.now.isLooping).toBe(true)
        await player.do((p) => p.loopOff())
        expect(player.now.isLooping).toBe(false)
    })

    it("keeps its settings through pause, seek and stop", async () => {
        const player = await renderPlayer()
        await player.playing(tone(), { html5 })
        await player.do((p) => {
            p.setVolume(0.4)
            p.setRate(1.5)
        })
        await player.do((p) => p.pause())
        await player.do((p) => p.seek(1))
        await player.do((p) => p.stop())
        await player.do((p) => p.play())
        await expect.poll(() => player.now.isPlaying).toBe(true)

        expect(player.now.volume).toBe(0.4)
        expect(player.now.rate).toBe(1.5)
        expect(await playbackSpeed(player.now.getPosition)).toBeCloseTo(1.5, 0)
    })

    it("starts each loaded file with fresh settings", async () => {
        const player = await renderPlayer()
        await player.ready(scale(), {
            html5,
            initialVolume: 0.2,
            initialMute: true,
            initialRate: 2,
            loop: true
        })
        await player.ready(scale(), { html5 })
        expect(player.now).toMatchObject({
            volume: 1,
            isMuted: false,
            rate: 1,
            isLooping: false
        })
    })
})

it("uses a volume that was set while muted after unmuting", async () => {
    const player = await renderPlayer()
    await player.playing(tone())
    await player.do((p) => p.mute())
    await player.do((p) => p.setVolume(0.4))
    await sleep(200)
    expect(audibleTones()).toEqual([])
    await player.do((p) => p.unmute())
    await expectLoudness(0.4)
})

/** Seconds of audio played per second of real time */
async function playbackSpeed(getPosition: () => number) {
    const startPosition = getPosition()
    const startTime = performance.now()
    await sleep(800)
    const played = getPosition() - startPosition
    return (played * 1000) / (performance.now() - startTime)
}
