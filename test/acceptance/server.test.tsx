import { renderToString } from "react-dom/server"
import { expect, it } from "vitest"

import {
    AudioPlayerProvider,
    useAudioPlayer,
    useAudioPlayerContext
} from "react-use-audio-player"

it("renders on the server in the unloaded state", () => {
    function Declarative() {
        const player = useAudioPlayer("/song.mp3", { autoplay: true })
        return <p>{player.isUnloaded ? "unloaded" : "loaded"}</p>
    }

    function Shared() {
        const player = useAudioPlayerContext()
        return <p>{player.isPlaying ? "playing" : "silent"}</p>
    }

    const html = renderToString(
        <AudioPlayerProvider>
            <Declarative />
            <Shared />
        </AudioPlayerProvider>
    )
    expect(html).toBe("<p>unloaded</p><p>silent</p>")
})
