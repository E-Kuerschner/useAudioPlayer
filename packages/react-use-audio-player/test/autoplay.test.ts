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

    const webAudio = new AudioSound({ src: createToneUrl(2), autoplay: true })
    const html5 = new AudioSound({
        src: createToneUrl(2),
        html5: true,
        autoplay: true
    })

    await expect.poll(() => webAudio.state).toBe("loaded")
    await expect.poll(() => html5.state).toBe("loaded")
    await sleep(300)
    expect(webAudio.isPlaying).toBe(false)
    expect(html5.isPlaying).toBe(false)

    await grantUserActivation()
    await expect.poll(() => webAudio.isPlaying).toBe(true)
    await expect.poll(() => html5.isPlaying).toBe(true)

    webAudio.unload()
    html5.unload()
})
