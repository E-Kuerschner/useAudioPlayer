import { useEffect } from "react"
import { useAudioPlayer } from "react-use-audio-player"
import { asset } from "@/tracks.ts"

/** Exercises HTML5 seeking through the `player` escape hatch, logging the load state on each event */
export const DebuggingRoute = () => {
    const { player, play, seek, isLoading, isReady } = useAudioPlayer(
        asset("baby_seal.m4a"),
        { html5: true }
    )

    useEffect(() => {
        if (!player) return
        const offSeek = player.on("seek", (position) =>
            console.log("seek", position, player.state)
        )
        const offLoad = player.on("load", () => console.log("load", player.state))
        return () => {
            offSeek()
            offLoad()
        }
    }, [player])

    return (
        <div>
            <p>{isLoading ? "loading" : isReady ? "ready" : "unloaded"}</p>
            <button onClick={play}>Play</button>
            <button onClick={() => seek(10)}>seek</button>
        </div>
    )
}
