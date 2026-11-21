import { useAudioPlayer } from "react-use-audio-player"
import { useEffect } from "react"
import { PlaybackControls } from "@/PlaybackControls.tsx"
import { Link } from "react-router-dom"
import { STREAM_URL } from "@/tracks.ts"

export function StreamingDemo() {
    const { load, ...player } = useAudioPlayer()

    useEffect(() => {
        load(STREAM_URL, { html5: true })
    }, [load])

    return (
        <div className="flex flex-col gap-4">
            <Link
                to=".."
                onClick={() => {
                    player.cleanup()
                }}
            >
                go back
            </Link>
            <div>
                <table>
                    <tbody>
                        {Object.entries(player).map(([k, v]) => {
                            if (typeof v === "function") return null

                            return (
                                <tr key={k}>
                                    <td>{k}</td>
                                    <td>{v?.toString() ?? "--"}</td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
            <PlaybackControls
                disabled={player.isLoading}
                isPlaying={player.isPlaying}
                onPlayPause={player.togglePlayPause}
                onStop={player.stop}
            />
        </div>
    )
}
