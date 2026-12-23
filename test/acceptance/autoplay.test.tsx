import { expect, it, vi } from "vitest"

import {
    audibleTones,
    grantUserActivation,
    isV4,
    renderPlayer,
    scale,
    sleep
} from "./harness"

// Nothing may interact with the page before the test does, and that cannot be undone, so this is a single test
it("waits for the user's first interaction when the browser blocks autoplay", async () => {
    expect(navigator.userActivation.hasBeenActive).toBe(false)

    // changed on purpose: v4 gives up on html5 audio with an error, v5 treats it like any other audio
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
    const streamed = await renderPlayer()
    await streamed.ready(scale(), { html5: true, autoplay: true })
    await sleep(300)
    expect(streamed.now.isPlaying).toBe(false)
    expect(streamed.now.error).toBe(
        isV4 ? "Failed to play audio source" : undefined
    )
    await streamed.unmount()
    consoleError.mockRestore()

    const player = await renderPlayer()
    await player.ready(scale(), { autoplay: true })
    await sleep(300)
    expect(audibleTones()).toEqual([])
    expect(player.now.isPlaying).toBe(false)
    expect(player.now.error).toBeUndefined()

    await grantUserActivation()
    await expect.poll(audibleTones).toEqual([400])
    expect(player.now.isPlaying).toBe(true)
})
