import { useEffect } from "react"
import { useAudioPlayer } from "react-use-audio-player"
import { Radio } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { PageHeader } from "@/components/site/PageHeader"
import { Panel } from "@/components/site/Panel"
import { Callout } from "@/components/site/Callout"
import { CodeBlock } from "@/components/site/CodeBlock"
import { StateInspector } from "@/components/site/StateInspector"
import { TransportControls } from "@/components/audio/TransportControls"
import { VolumeControl } from "@/components/audio/VolumeControl"
import { STREAM_URL } from "@/tracks"
import { demoInfo } from "./registry"

const info = demoInfo("/streaming")

export function StreamingDemo() {
    const { load, ...player } = useAudioPlayer()

    useEffect(() => {
        load(STREAM_URL, { stream: true })
    }, [load])

    return (
        <>
            <PageHeader
                title={info.title}
                description={info.description}
                meta={
                    player.isPlaying && (
                        <Badge variant="live">
                            <span className="size-1.5 animate-pulse rounded-full bg-current" />
                            LIVE
                        </Badge>
                    )
                }
            />

            <div className="flex flex-col gap-6">
                {player.error && <Callout variant="error">{player.error}</Callout>}

                <Panel className="flex flex-wrap items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                        <span className="grid size-12 place-items-center rounded-lg bg-accent text-accent-foreground">
                            <Radio className="size-6" />
                        </span>
                        <div>
                            <p className="font-semibold">TooHotRadio</p>
                            <p className="text-sm text-muted-foreground">128 kbps internet radio</p>
                        </div>
                    </div>
                    <VolumeControl
                        volume={player.volume}
                        onVolumeChange={player.setVolume}
                        isMuted={player.isMuted}
                        onToggleMute={player.toggleMute}
                        disabled={!player.isReady}
                    />
                    <TransportControls
                        isPlaying={player.isPlaying}
                        loading={player.isLoading}
                        onPlayPause={player.togglePlayPause}
                        onStop={player.stop}
                    />
                </Panel>

                <Callout>
                    <strong>Playback starts while the audio downloads.</strong>
                    <span>
                        Loading with <code className="font-mono">stream: true</code> starts playback
                        without waiting for the whole file. A live stream never ends, so its{" "}
                        <code className="font-mono">duration</code> is{" "}
                        <code className="font-mono">Infinity</code> and seeking is disabled.
                        Volume, mute and fades work just like any other sound.
                    </span>
                </Callout>

                <CodeBlock code={`const { load } = useAudioPlayer()\n\nload("${STREAM_URL}", { stream: true })`} />

                <Panel title="Player state">
                    <StateInspector state={player} />
                </Panel>
            </div>
        </>
    )
}
