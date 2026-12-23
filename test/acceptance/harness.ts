import { afterEach, beforeEach, expect, inject } from "vitest"
import { renderHook } from "vitest-browser-react"

// taps the browser's audio output, so it has to come before the library
import { type Tone, audibleTones } from "./speakers"
import {
    type AudioLoadOptions,
    type AudioPlayer,
    useAudioPlayer
} from "react-use-audio-player"
import { grantUserActivation, sleep } from "../fixtures"

export { audibleTones, loudness } from "./speakers"
export { grantUserActivation, sleep }

export const isV4 = inject("libraryVersion") === "v4"

/**
 * The two ways to load audio. `html5` is what v4 calls the option and v5 still accepts,
 * so the same code runs against both versions.
 */
export const MODES = [
    { mode: "default loading", html5: false },
    { mode: "html5 (streamed) loading", html5: true }
] as const

let urlCount = 0

/** URL of a file that plays the given tones one after another. Unique, so nothing is cached between tests */
export function audioUrl(
    tones: Array<[hz: number, seconds: number]>,
    { extension = ".wav", delay = 0, origin = "" } = {}
): string {
    const name = tones.map((tone) => tone.join("x")).join("_")
    return `${origin}/test-audio/${name}${extension}?id=${++urlCount}&delay=${delay}`
}

/** A 4 second file whose tone changes every second, so the audible tone reveals the real playhead */
export const scale = () =>
    audioUrl([
        [400, 1],
        [800, 1],
        [1600, 1],
        [3200, 1]
    ])

/**
 * Waits until exactly this tone of `scale()` is heard. The time limit is shorter than one of its tones,
 * so playing on from the wrong position until the right tone comes around does not count.
 */
export const expectToHearNow = (tone: Tone) =>
    expect.poll(audibleTones, { interval: 20, timeout: 900 }).toEqual([tone])

const cleanups: Array<() => Promise<void>> = []
export const onCleanup = (cleanup: () => Promise<void>) =>
    void cleanups.push(cleanup)

afterEach(async () => {
    for (const cleanup of cleanups.splice(0)) await cleanup()
})

// a sound leaking out of one test would make the next one unreliable
beforeEach(async () => {
    await expect.poll(audibleTones).toEqual([])
})

/** Renders `useAudioPlayer()` and returns handles for driving it the way an app would */
export async function renderPlayer() {
    const { result, act, unmount } = await renderHook(() => useAudioPlayer())
    onCleanup(unmount)

    const player = {
        /** The latest value returned from the hook */
        get now(): AudioPlayer {
            return result.current
        },
        /** Calls controls on the latest value returned from the hook, as an event handler would */
        do: (action: (player: AudioPlayer) => void) =>
            act(async () => {
                action(result.current)
                // v4 updates its state in a timeout, v5 does so immediately
                await sleep(20)
            }),
        load: (src: string, options?: AudioLoadOptions) =>
            act(() => result.current.load(src, options)),
        /** Loads audio and waits until it is ready */
        ready: async (src: string, options?: AudioLoadOptions) => {
            await player.load(src, options)
            await expect.poll(() => result.current.isReady).toBe(true)
        },
        /** Loads audio, starts it and waits until it can be heard */
        playing: async (src: string, options?: AudioLoadOptions) => {
            await player.ready(src, options)
            await player.do((p) => p.play())
            await expect.poll(() => result.current.isPlaying).toBe(true)
            await expect.poll(audibleTones).not.toEqual([])
        },
        unmount
    }
    return player
}

/** The parts of the state that describe what the player is doing */
export const status = (player: {
    now: Pick<AudioPlayer, "isPlaying" | "isPaused" | "isStopped">
}) => {
    const { isPlaying, isPaused, isStopped } = player.now
    return { isPlaying, isPaused, isStopped }
}

export const PLAYING = { isPlaying: true, isPaused: false, isStopped: false }
export const PAUSED = { isPlaying: false, isPaused: true, isStopped: false }
export const STOPPED = { isPlaying: false, isPaused: false, isStopped: true }
