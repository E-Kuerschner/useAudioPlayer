import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { renderHook } from "vitest-browser-react"

import {
    MODES,
    STOPPED,
    audibleTones,
    audioUrl,
    expectToHearNow,
    grantUserActivation,
    isV4,
    loudness,
    onCleanup,
    renderPlayer,
    scale,
    sleep,
    status
} from "./harness"
import { useAudioPlayer } from "react-use-audio-player"

/**
 * Every place where v5 deliberately behaves differently from v4, with the outcome in both versions.
 * These are listed under "Behavior changes" in the v5 migration guide; keep the two in step.
 */

beforeAll(grantUserActivation)
afterEach(() => void vi.restoreAllMocks())

const tone = () => audioUrl([[400, 6]])

describe.each(MODES)("changed on purpose, with $mode", ({ html5 }) => {
    it("controls used while loading: v4 loses them, v5 applies them", async () => {
        const src = () =>
            audioUrl(
                [
                    [400, 2],
                    [800, 4]
                ],
                { delay: 300 }
            )
        const player = await renderPlayer()
        await player.load(src(), { html5 })
        await player.do((p) => {
            p.setVolume(0.5)
            p.seek(3)
            p.play()
        })
        await expect.poll(() => player.now.isReady).toBe(true)
        await sleep(500)
        expect(player.now.isPlaying).toBe(!isV4)
        expect(player.now.volume).toBe(isV4 ? 1 : 0.5)
        expect(audibleTones()).toEqual(isV4 ? [] : [800])

        // changing your mind about autoplay
        await player.load(src(), { html5, autoplay: true })
        await player.do((p) => p.pause())
        await expect.poll(() => player.now.isReady).toBe(true)
        await sleep(500)
        expect(player.now.isPlaying).toBe(isV4)
    })

    it("a volume outside 0 to 1: v4 ignores it, v5 uses the nearest valid one", async () => {
        const player = await renderPlayer()
        await player.playing(tone(), { html5, initialVolume: 0.5 })
        await player.do((p) => p.setVolume(1.2))
        expect(player.now.volume).toBe(isV4 ? 0.5 : 1)
        await player.do((p) => p.setVolume(-0.2))
        expect(player.now.volume).toBe(isV4 ? 0.5 : 0)
    })

    it("seeking to before the start: v4 ignores it, v5 goes to the start", async () => {
        const player = await renderPlayer()
        await player.playing(scale(), { html5 })
        await player.do((p) => p.seek(2.1))
        await expectToHearNow(1600)
        await player.do((p) => p.seek(-5))
        await sleep(300)
        expect(audibleTones()).toEqual([isV4 ? 1600 : 400])
    })

    it("a rate of 0: v4 breaks playback, v5 ignores it", async () => {
        const player = await renderPlayer()
        await player.playing(tone(), { html5 })
        await player.do((p) => p.setRate(0))
        await sleep(300)
        expect(player.now.rate).toBe(isV4 ? 0 : 1)
        expect(audibleTones()).toEqual(isV4 ? [] : [400])
    })

    it("pausing during a fade: both end the fade, only v5 reports the volume", async () => {
        const player = await renderPlayer()
        await player.playing(tone(), { html5 })
        await player.do((p) => p.fade(1, 0.2, 2000))
        await sleep(200)
        await player.do((p) => p.pause())
        await player.do((p) => p.play())
        await expect.poll(() => loudness(400)).toBeCloseTo(0.2, 1)
        if (isV4) expect(player.now.volume).toBeGreaterThan(0.5)
        else expect(player.now.volume).toBe(0.2)
    })

    it("muting during a fade: v4 ends the fade, v5 finishes it silently", async () => {
        const player = await renderPlayer()
        await player.playing(tone(), { html5 })
        await player.do((p) => p.fade(1, 0.2, 600))
        await sleep(200)
        await player.do((p) => p.mute())
        await sleep(700)
        expect(audibleTones()).toEqual([])
        if (isV4) expect(player.now.volume).toBeGreaterThan(0.3)
        else expect(player.now.volume).toBe(0.2)

        // v4 would mute later html5 tests too, see "muting one player" below
        await player.do((p) => p.unmute())
    })

    it("onpause when nothing is playing: v4 calls it, v5 does not", async () => {
        const onpause = vi.fn()
        const player = await renderPlayer()
        await player.ready(tone(), { html5, onpause })
        await player.do((p) => p.pause())
        await sleep(100)
        expect(onpause).toHaveBeenCalledTimes(isV4 ? 1 : 0)
        expect(status(player)).toEqual(STOPPED)
    })

    it("callbacks when two hooks load the same file: v4 only calls the first hook's", async () => {
        const src = tone()
        const callbacks = [vi.fn(), vi.fn()]
        const renderWith = async (onplay: () => void) => {
            const hook = await renderHook(() =>
                useAudioPlayer(src, { html5, onplay })
            )
            onCleanup(hook.unmount)
            return hook
        }
        const first = await renderWith(callbacks[0])
        await renderWith(callbacks[1])
        await expect.poll(() => first.result.current.isReady).toBe(true)
        await first.act(() => first.result.current.play())
        await expect.poll(audibleTones).toEqual([400])
        // the sound itself is shared in both versions
        await expect.poll(() => loudness(400)).toBeCloseTo(1, 1)
        expect(callbacks.map((callback) => callback.mock.calls.length)).toEqual(
            isV4 ? [1, 0] : [1, 1]
        )
    })

    it("state after a load error: v4 keeps loading, v5 is unloaded", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {})
        const player = await renderPlayer()
        await player.load("/test-audio/missing.wav", { html5 })
        await expect
            .poll(() => player.now.error)
            .toBe("Failed to load audio source")
        expect(player.now.isLoading).toBe(isV4)
        expect(player.now.isUnloaded).toBe(!isV4)
    })
})

it("state after cleanup, with default loading: v4 leaves the old state, v5 resets it", async () => {
    const player = await renderPlayer()
    await player.playing(tone(), { initialVolume: 0.5 })
    await player.do((p) => p.cleanup())
    expect(player.now.isReady).toBe(isV4)
    expect(player.now.isUnloaded).toBe(!isV4)
    expect(player.now.volume).toBe(isV4 ? 0.5 : 1)
})

it("volume changed while muted, with html5: v4 plays at the old volume after unmuting", async () => {
    const player = await renderPlayer()
    await player.playing(tone(), { html5: true })
    await player.do((p) => p.mute())
    await player.do((p) => p.setVolume(0.4))
    await sleep(200)
    expect(audibleTones()).toEqual([])
    await player.do((p) => p.unmute())
    expect(player.now.volume).toBe(0.4)
    await expect.poll(() => loudness(400)).toBeCloseTo(isV4 ? 1 : 0.4, 1)
})

it("muting one player, with html5: v4 also silences a later one, v5 keeps them separate", async () => {
    const first = await renderPlayer()
    await first.playing(tone(), { html5: true })
    await first.do((p) => p.mute())
    await first.unmount()

    const second = await renderPlayer()
    await second.load(tone(), { html5: true, autoplay: true })
    await expect.poll(() => second.now.getPosition()).toBeGreaterThan(0.3)
    expect(second.now.isMuted).toBe(false)
    expect(audibleTones()).toEqual(isV4 ? [] : [400])

    // leaves v4's reused <audio> element unmuted for the tests that follow
    await second.do((p) => p.mute())
    await second.do((p) => p.unmute())
})

it("control functions: v4 creates new ones on every render, v5 keeps them", async () => {
    const player = await renderPlayer()
    const { play, seek } = player.now
    await player.ready(tone())
    expect(player.now.play === play).toBe(!isV4)
    expect(player.now.seek === seek).toBe(!isV4)
})
