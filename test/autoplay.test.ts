import { expect, it } from "vitest"

import { AudioSound } from "../src/engine/AudioSound"
import { createToneUrl, grantUserActivation, sleep } from "./fixtures"

/**
 * Runs without prior user activation (each test file gets a fresh page):
 * browsers block audio until a gesture, and requested playback must start automatically after one.
 * Both engines are checked within a single test because activation cannot be revoked once granted.
 */
it("defers autoplay until a user gesture for both engines", async () => {
    expect(navigator.userActivation.hasBeenActive).toBe(false)

    const buffered = new AudioSound({ src: createToneUrl(2), autoplay: true })
    const streamed = new AudioSound({
        src: createToneUrl(2),
        stream: true,
        autoplay: true
    })

    await expect.poll(() => buffered.state).toBe("loaded")
    await expect.poll(() => streamed.state).toBe("loaded")
    await sleep(300)
    expect(buffered.isPlaying).toBe(false)
    expect(streamed.isPlaying).toBe(false)

    await grantUserActivation()
    await expect.poll(() => buffered.isPlaying).toBe(true)
    await expect.poll(() => streamed.isPlaying).toBe(true)

    buffered.unload()
    streamed.unload()
})
