import { useState } from "react"
import { useAudioPlayer } from "react-use-audio-player"
import { PageHeader } from "@/components/site/PageHeader"
import { Panel } from "@/components/site/Panel"
import { CodeBlock } from "@/components/site/CodeBlock"
import { PlayerCard } from "@/components/audio/PlayerCard"
import { TrackList } from "@/components/audio/TrackList"
import { tracks } from "@/tracks"
import { demoInfo } from "./registry"

const info = demoInfo("/declarative")

export function DeclarativeDemo() {
    const [track, setTrack] = useState(tracks[0])
    const player = useAudioPlayer(track.url, { autoplay: true })

    return (
        <>
            <PageHeader title={info.title} description={info.description} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
                <Panel title="Tracks">
                    <TrackList
                        tracks={tracks}
                        selectedUrl={track.url}
                        isPlaying={player.isPlaying}
                        onSelect={setTrack}
                    />
                </Panel>
                <div className="flex flex-col gap-6">
                    <PlayerCard player={player} title={track.title} subtitle="Autoplays on change" />
                    <CodeBlock
                        code={`const [track, setTrack] = useState(tracks[0])\nconst player = useAudioPlayer(track.url, { autoplay: true })`}
                    />
                </div>
            </div>
        </>
    )
}
