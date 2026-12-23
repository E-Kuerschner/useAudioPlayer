import { StrictMode, type ReactNode } from "react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { render, renderHook } from "vitest-browser-react"

import {
    AudioPlayerProvider,
    useAudioPlayer,
    useAudioPlayerContext
} from "../src"
import { ENGINES, createToneUrl, grantUserActivation, sleep } from "./fixtures"

const LONG = 4 // seconds
const SHORT = 0.4 // seconds

beforeAll(async () => {
    await grantUserActivation()
})

let unmounts: Array<() => Promise<void>> = []
afterEach(async () => {
    for (const unmount of unmounts) await unmount()
    unmounts = []
})

async function renderPlayer() {
    const hook = await renderHook(() => useAudioPlayer())
    unmounts.push(hook.unmount)
    return hook
}

describe.each(ENGINES)("useAudioPlayer with $name", ({ stream }) => {
    it("transitions from unloaded to loading to ready and reports duration", async () => {
        const onload = vi.fn()
        const { result, act } = await renderPlayer()
        expect(result.current.isUnloaded).toBe(true)

        await act(() =>
            result.current.load(createToneUrl(LONG), { stream, onload })
        )
        expect(result.current.isLoading).toBe(true)

        await expect.poll(() => result.current.isReady).toBe(true)
        expect(result.current.isLoading).toBe(false)
        expect(result.current.isUnloaded).toBe(false)
        expect(result.current.isStopped).toBe(true)
        expect(result.current.duration).toBeCloseTo(LONG, 1)
        expect(onload).toHaveBeenCalledOnce()
        expect(result.current.player?.engineKind).toBe(
            stream ? "stream" : "buffer"
        )
    })

    it("applies initial options", async () => {
        const { result, act } = await renderPlayer()
        await act(() =>
            result.current.load(createToneUrl(LONG), {
                stream,
                initialVolume: 0.3,
                initialMute: true,
                initialRate: 1.5,
                loop: true
            })
        )
        await expect.poll(() => result.current.isReady).toBe(true)

        expect(result.current.volume).toBe(0.3)
        expect(result.current.isMuted).toBe(true)
        expect(result.current.rate).toBe(1.5)
        expect(result.current.isLooping).toBe(true)
    })

    it("autoplays once loaded", async () => {
        const onplay = vi.fn()
        const { result, act } = await renderPlayer()
        await act(() =>
            result.current.load(createToneUrl(LONG), {
                stream,
                autoplay: true,
                onplay
            })
        )

        await expect.poll(() => result.current.isPlaying).toBe(true)
        expect(onplay).toHaveBeenCalledOnce()
        await expect.poll(() => result.current.getPosition()).toBeGreaterThan(0.2)
    })

    it("plays when play() is called before the audio has loaded", async () => {
        const { result, act } = await renderPlayer()
        await act(() => {
            result.current.load(createToneUrl(LONG), { stream })
            result.current.play()
        })
        await expect.poll(() => result.current.isPlaying).toBe(true)
    })

    it("plays, pauses and resumes from the paused position", async () => {
        const onpause = vi.fn()
        const { result, act } = await renderPlayer()
        await act(() =>
            result.current.load(createToneUrl(LONG), { stream, onpause })
        )
        await expect.poll(() => result.current.isReady).toBe(true)

        await act(() => result.current.play())
        await expect.poll(() => result.current.isPlaying).toBe(true)
        await sleep(500)

        await act(() => result.current.pause())
        expect(result.current.isPlaying).toBe(false)
        expect(result.current.isPaused).toBe(true)
        expect(result.current.isStopped).toBe(false)
        expect(onpause).toHaveBeenCalledOnce()

        const pausedAt = result.current.getPosition()
        expect(pausedAt).toBeGreaterThan(0.2)
        await sleep(300)
        expect(result.current.getPosition()).toBeCloseTo(pausedAt, 2)

        await act(() => result.current.togglePlayPause())
        await expect.poll(() => result.current.isPlaying).toBe(true)
        await sleep(300)
        expect(result.current.getPosition()).toBeGreaterThan(pausedAt + 0.15)

        await act(() => result.current.togglePlayPause())
        expect(result.current.isPaused).toBe(true)
    })

    it("does not start a second playback when play is called repeatedly", async () => {
        const onplay = vi.fn()
        const { result, act } = await renderPlayer()
        await act(() =>
            result.current.load(createToneUrl(LONG), { stream, onplay })
        )
        await expect.poll(() => result.current.isReady).toBe(true)

        await act(() => {
            result.current.play()
            result.current.play()
        })
        await expect.poll(() => result.current.isPlaying).toBe(true)
        await act(() => result.current.play())
        await sleep(100)
        expect(onplay).toHaveBeenCalledOnce()
    })

    it("stops and resets the playhead", async () => {
        const onstop = vi.fn()
        const { result, act } = await renderPlayer()
        await act(() =>
            result.current.load(createToneUrl(LONG), {
                stream,
                autoplay: true,
                onstop
            })
        )
        await expect.poll(() => result.current.isPlaying).toBe(true)
        await sleep(300)

        await act(() => result.current.stop())
        expect(result.current.isPlaying).toBe(false)
        expect(result.current.isStopped).toBe(true)
        expect(result.current.isPaused).toBe(false)
        expect(result.current.getPosition()).toBe(0)
        expect(onstop).toHaveBeenCalledOnce()
    })

    it("seeks while paused and while playing", async () => {
        const { result, act } = await renderPlayer()
        await act(() => result.current.load(createToneUrl(LONG), { stream }))
        await expect.poll(() => result.current.isReady).toBe(true)

        const seekListener = vi.fn()
        result.current.player?.once("seek", seekListener)

        await act(() => result.current.seek(2))
        expect(result.current.getPosition()).toBeCloseTo(2, 1)
        expect(result.current.isPaused).toBe(true)
        expect(seekListener).toHaveBeenCalledOnce()

        await act(() => result.current.play())
        await expect.poll(() => result.current.isPlaying).toBe(true)
        expect(result.current.getPosition()).toBeGreaterThanOrEqual(1.9)

        await act(() => result.current.seek(0.5))
        expect(result.current.isPlaying).toBe(true)
        const position = result.current.getPosition()
        expect(position).toBeGreaterThanOrEqual(0.45)
        expect(position).toBeLessThan(1)
    })

    it("changes volume, rate, mute and loop", async () => {
        const { result, act } = await renderPlayer()
        await act(() => result.current.load(createToneUrl(LONG), { stream }))
        await expect.poll(() => result.current.isReady).toBe(true)

        await act(() => result.current.setVolume(0.25))
        expect(result.current.volume).toBe(0.25)
        await act(() => result.current.setVolume(5))
        expect(result.current.volume).toBe(1)

        await act(() => result.current.setRate(2))
        expect(result.current.rate).toBe(2)

        await act(() => result.current.mute())
        expect(result.current.isMuted).toBe(true)
        await act(() => result.current.toggleMute())
        expect(result.current.isMuted).toBe(false)
        await act(() => result.current.toggleMute())
        expect(result.current.isMuted).toBe(true)
        await act(() => result.current.unmute())
        expect(result.current.isMuted).toBe(false)

        await act(() => result.current.loopOn())
        expect(result.current.isLooping).toBe(true)
        await act(() => result.current.toggleLoop())
        expect(result.current.isLooping).toBe(false)
        await act(() => result.current.toggleLoop())
        expect(result.current.isLooping).toBe(true)
        await act(() => result.current.loopOff())
        expect(result.current.isLooping).toBe(false)
    })

    it("plays faster at a higher rate", async () => {
        const { result, act } = await renderPlayer()
        await act(() =>
            result.current.load(createToneUrl(LONG), {
                stream,
                initialRate: 2,
                autoplay: true
            })
        )
        await expect.poll(() => result.current.getPosition()).toBeGreaterThan(0.1)
        const start = result.current.getPosition()
        await sleep(1000)
        const advanced = result.current.getPosition() - start
        // media elements update currentTime coarsely, so allow generous tolerance
        expect(advanced).toBeGreaterThan(1.6)
        expect(advanced).toBeLessThan(2.4)
    })

    it("ends, resets to stopped and calls onend", async () => {
        const onend = vi.fn()
        const { result, act } = await renderPlayer()
        await act(() =>
            result.current.load(createToneUrl(SHORT), {
                stream,
                autoplay: true,
                onend
            })
        )
        await expect.poll(() => result.current.isPlaying).toBe(true)
        await expect.poll(() => onend.mock.calls.length).toBe(1)

        expect(result.current.isPlaying).toBe(false)
        expect(result.current.isStopped).toBe(true)
        expect(result.current.getPosition()).toBe(0)
    })

    it("loops, calling onend on every iteration", async () => {
        const onend = vi.fn()
        const { result, act } = await renderPlayer()
        await act(() =>
            result.current.load(createToneUrl(SHORT), {
                stream,
                autoplay: true,
                loop: true,
                onend
            })
        )
        await expect
            .poll(() => onend.mock.calls.length, { timeout: 5000 })
            .toBeGreaterThanOrEqual(2)
        expect(result.current.isPlaying).toBe(true)
        expect(result.current.getPosition()).toBeLessThanOrEqual(SHORT)

        // turning looping off lets the current iteration finish
        await act(() => result.current.loopOff())
        await expect.poll(() => result.current.isPlaying).toBe(false)
        expect(result.current.isStopped).toBe(true)
    })

    it("fades the volume", async () => {
        const { result, act } = await renderPlayer()
        await act(() =>
            result.current.load(createToneUrl(LONG), { stream, autoplay: true })
        )
        await expect.poll(() => result.current.isPlaying).toBe(true)

        const onFade = vi.fn()
        result.current.player?.once("fade", onFade)
        await act(() => result.current.fade(1, 0, 400))

        await sleep(200)
        const midway = result.current.player?.volume ?? -1
        expect(midway).toBeGreaterThan(0.2)
        expect(midway).toBeLessThan(0.8)

        await expect.poll(() => onFade.mock.calls.length).toBe(1)
        expect(result.current.volume).toBe(0)
    })

    it("ends a running fade at its target volume when paused", async () => {
        const { result, act } = await renderPlayer()
        await act(() =>
            result.current.load(createToneUrl(LONG), { stream, autoplay: true })
        )
        await expect.poll(() => result.current.isPlaying).toBe(true)

        await act(() => result.current.fade(1, 0.2, 2000))
        await sleep(100)
        await act(() => result.current.pause())
        expect(result.current.volume).toBe(0.2)
    })

    it("reports load errors", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {})
        const { result, act } = await renderPlayer()
        await act(() =>
            result.current.load("/definitely-not-here.wav", { stream })
        )

        await expect.poll(() => result.current.error).toBe(
            "Failed to load audio source"
        )
        expect(result.current.isLoading).toBe(false)
        expect(result.current.isReady).toBe(false)

        // loading another sound clears the error
        await act(() => result.current.load(createToneUrl(LONG), { stream }))
        expect(result.current.error).toBeUndefined()
        await expect.poll(() => result.current.isReady).toBe(true)
        vi.restoreAllMocks()
    })

    it("cleanup unloads the sound and resets state", async () => {
        const { result, act } = await renderPlayer()
        await act(() =>
            result.current.load(createToneUrl(LONG), { stream, autoplay: true })
        )
        await expect.poll(() => result.current.isPlaying).toBe(true)
        const sound = result.current.player

        await act(() => result.current.cleanup())
        expect(sound?.state).toBe("unloaded")
        expect(sound?.isPlaying).toBe(false)
        expect(result.current.isUnloaded).toBe(true)
        expect(result.current.isPlaying).toBe(false)
        expect(result.current.player).toBeNull()
        expect(result.current.src).toBeNull()
    })
})

it("streams files the browser does not let the page download, such as other domains without CORS headers", async () => {
    const fetchSpy = vi
        .spyOn(window, "fetch")
        .mockRejectedValueOnce(new TypeError("Failed to fetch"))
    const { result, act } = await renderPlayer()
    await act(() =>
        result.current.load(createToneUrl(LONG), { autoplay: true })
    )

    await expect.poll(() => result.current.isPlaying).toBe(true)
    await expect.poll(() => result.current.getPosition()).toBeGreaterThan(0.2)
    expect(result.current.player?.engineKind).toBe("stream")
    expect(result.current.error).toBeUndefined()
    fetchSpy.mockRestore()
})

it("treats the deprecated html5 option as stream", async () => {
    const { result, act } = await renderPlayer()
    await act(() => result.current.load(createToneUrl(LONG), { html5: true }))
    expect(result.current.player?.engineKind).toBe("stream")
})

describe("useAudioPlayer (declarative src)", () => {
    it("loads the src, reloads when it changes and unloads on unmount", async () => {
        const first = createToneUrl(LONG)
        const second = createToneUrl(LONG / 2)

        const hook = await renderHook(
            (src?: string) => useAudioPlayer(src ?? first, { autoplay: true }),
            { initialProps: first }
        )
        const { result } = hook
        expect(result.current.src).toBe(first)
        expect("load" in result.current && result.current.load).toBeFalsy()
        await expect.poll(() => result.current.isPlaying).toBe(true)
        const firstSound = result.current.player

        await hook.rerender(second)
        expect(result.current.src).toBe(second)
        expect(firstSound?.state).toBe("unloaded")
        await expect.poll(() => result.current.duration).toBeCloseTo(LONG / 2, 1)

        const secondSound = result.current.player
        await hook.unmount()
        expect(secondSound?.state).toBe("unloaded")
    })

    it("plays a single sound under StrictMode", async () => {
        const src = createToneUrl(LONG)
        const onplay = vi.fn()
        const hook = await renderHook(
            () => useAudioPlayer(src, { autoplay: true, onplay }),
            {
                wrapper: ({ children }: { children: ReactNode }) => (
                    <StrictMode>{children}</StrictMode>
                )
            }
        )
        unmounts.push(hook.unmount)

        await expect.poll(() => hook.result.current.isPlaying).toBe(true)
        await sleep(200)
        expect(onplay).toHaveBeenCalledOnce()
        expect(hook.result.current.player?.state).toBe("loaded")
    })
})

describe("useAudioPlayerContext", () => {
    it("shares a single player between components", async () => {
        const src = createToneUrl(LONG)

        function Loader() {
            const { load, isReady } = useAudioPlayerContext()
            return (
                <button onClick={() => load(src, { autoplay: true })}>
                    {isReady ? "ready" : "load"}
                </button>
            )
        }

        function Status() {
            const { isPlaying, togglePlayPause } = useAudioPlayerContext()
            return (
                <button onClick={togglePlayPause}>
                    {isPlaying ? "pause" : "play"}
                </button>
            )
        }

        const screen = await render(
            <AudioPlayerProvider>
                <Loader />
                <Status />
            </AudioPlayerProvider>
        )
        unmounts.push(screen.unmount)

        await screen.getByRole("button", { name: "load" }).click()
        await expect.element(screen.getByText("ready")).toBeVisible()
        await expect.element(screen.getByText("pause")).toBeVisible()

        await screen.getByRole("button", { name: "pause" }).click()
        await expect.element(screen.getByText("play")).toBeVisible()
    })

    it("throws when used outside of a provider", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {})
        await expect(
            renderHook(() => useAudioPlayerContext())
        ).rejects.toThrow(/AudioPlayerProvider/)
        vi.restoreAllMocks()
    })
})

describe("player escape hatch", () => {
    it("keeps hook state in sync with changes made through the AudioSound", async () => {
        const { result, act } = await renderPlayer()
        await act(() => result.current.load(createToneUrl(LONG), {}))
        await expect.poll(() => result.current.isReady).toBe(true)

        const player = result.current.player!
        await act(() => {
            player.setLoop(true)
            player.setVolume(0.5)
            player.play()
        })
        await expect.poll(() => result.current.isPlaying).toBe(true)
        expect(result.current.isLooping).toBe(true)
        expect(result.current.volume).toBe(0.5)
    })
})

describe("controls", () => {
    it("have stable identities across renders", async () => {
        const { result, act } = await renderPlayer()
        const { play, seek, getPosition } = result.current
        await act(() => result.current.load(createToneUrl(LONG), {}))
        await expect.poll(() => result.current.isReady).toBe(true)

        expect(result.current.play).toBe(play)
        expect(result.current.seek).toBe(seek)
        expect(result.current.getPosition).toBe(getPosition)
    })
})
