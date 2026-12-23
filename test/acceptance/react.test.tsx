import { StrictMode, useState } from "react"
import { beforeAll, describe, expect, it, vi } from "vitest"
import { render, renderHook } from "vitest-browser-react"

import {
    MODES,
    audibleTones,
    audioUrl,
    grantUserActivation,
    loudness,
    onCleanup,
    renderPlayer,
    sleep
} from "./harness"
import {
    AudioPlayerProvider,
    useAudioPlayer,
    useAudioPlayerContext
} from "react-use-audio-player"

beforeAll(grantUserActivation)

describe.each(MODES)("useAudioPlayer(src) with $mode", ({ html5 }) => {
    it("loads on mount and goes silent on unmount", async () => {
        const src = audioUrl([[400, 4]])
        const { result, unmount } = await renderHook(() =>
            useAudioPlayer(src, { html5, autoplay: true })
        )
        await expect.poll(audibleTones).toEqual([400])
        expect(result.current.src).toBe(src)
        expect(result.current.isPlaying).toBe(true)
        // `load` is left out so the two styles are not mixed
        expect((result.current as { load?: unknown }).load).toBeUndefined()

        await unmount()
        await expect.poll(audibleTones).toEqual([])
    })

    it("switches audio when the src changes, and only then", async () => {
        const first = audioUrl([[400, 6]])
        const second = audioUrl([[1100, 6]])
        const onload = vi.fn()
        const hook = await renderHook(
            (src: string | undefined) =>
                useAudioPlayer(src!, { html5, autoplay: true, onload }),
            { initialProps: first }
        )
        onCleanup(hook.unmount)
        await expect.poll(audibleTones).toEqual([400])

        await hook.rerender(first)
        await sleep(200)
        expect(onload).toHaveBeenCalledOnce()
        expect(audibleTones()).toEqual([400])

        await hook.rerender(second)
        await expect.poll(audibleTones).toEqual([1100])
        expect(hook.result.current.src).toBe(second)
        expect(onload).toHaveBeenCalledTimes(2)
    })

    it("plays one sound under StrictMode, which mounts everything twice", async () => {
        const src = audioUrl([[400, 4]])
        const { result, unmount } = await renderHook(
            () => useAudioPlayer(src, { html5, autoplay: true }),
            { wrapper: StrictMode }
        )
        onCleanup(unmount)
        await expect.poll(audibleTones).toEqual([400])
        await sleep(300)
        expect(loudness(400)).toBeCloseTo(1, 1)
        expect(result.current.isPlaying).toBe(true)
    })

    it("goes silent when a component that called load unmounts", async () => {
        const player = await renderPlayer()
        await player.playing(audioUrl([[400, 4]]), { html5 })
        await player.unmount()
        await expect.poll(audibleTones).toEqual([])
    })
})

it("plays several players at once and controls them separately", async () => {
    const a = await renderPlayer()
    const b = await renderPlayer()
    await a.playing(audioUrl([[400, 6]]))
    await b.playing(audioUrl([[1100, 6]]))
    await expect.poll(audibleTones).toEqual([400, 1100])

    await a.do((p) => p.setVolume(0.5))
    await expect.poll(() => loudness(400)).toBeCloseTo(0.5, 1)
    expect(loudness(1100)).toBeCloseTo(1, 1)
    expect(b.now.volume).toBe(1)

    await a.do((p) => p.pause())
    await expect.poll(audibleTones).toEqual([1100])
    expect(b.now.isPlaying).toBe(true)
})

describe("AudioPlayerProvider", () => {
    function PlayButton() {
        const { togglePlayPause, isPlaying } = useAudioPlayerContext()
        return (
            <button onClick={togglePlayPause}>
                {isPlaying ? "Pause" : "Play"}
            </button>
        )
    }

    it("shares one player, which outlives the components that use it", async () => {
        const src = audioUrl([[400, 10]])

        function TrackPage() {
            const { load, isReady } = useAudioPlayerContext()
            return (
                <button onClick={() => load(src, { autoplay: true })}>
                    {isReady ? "Loaded" : "Load"}
                </button>
            )
        }

        function App() {
            const [open, setOpen] = useState(true)
            return (
                <AudioPlayerProvider>
                    {open && <TrackPage />}
                    <button onClick={() => setOpen(false)}>Leave page</button>
                    <PlayButton />
                </AudioPlayerProvider>
            )
        }

        const app = await render(<App />)
        const button = (name: string) => app.getByRole("button", { name })
        await button("Load").click()
        await expect.element(button("Loaded")).toBeVisible()
        await expect.element(button("Pause")).toBeVisible()
        await expect.poll(audibleTones).toEqual([400])

        await button("Leave page").click()
        await expect.element(button("Loaded")).not.toBeInTheDocument()
        await sleep(200)
        expect(audibleTones()).toEqual([400])

        await button("Pause").click()
        await expect.element(button("Play")).toBeVisible()
        await expect.poll(audibleTones).toEqual([])

        await button("Play").click()
        await expect.poll(audibleTones).toEqual([400])
        await app.unmount()
        await expect.poll(audibleTones).toEqual([])
    })

    it("explains what is wrong when the provider is missing", async () => {
        const consoleError = vi
            .spyOn(console, "error")
            .mockImplementation(() => {})
        await expect(renderHook(() => useAudioPlayerContext())).rejects.toThrow(
            "useAudioPlayerContext must be used within an AudioPlayerProvider"
        )
        consoleError.mockRestore()
    })
})
