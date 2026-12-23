import { useState } from "react"
import { useAudioPlayer } from "react-use-audio-player"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Slider } from "@/components/ui/slider"
import { PageHeader } from "@/components/site/PageHeader"
import { Panel } from "@/components/site/Panel"
import { Field } from "@/components/site/Field"
import { Callout } from "@/components/site/Callout"
import { StateInspector } from "@/components/site/StateInspector"
import { PlayerCard } from "@/components/audio/PlayerCard"
import { RateControl } from "@/components/audio/RateControl"
import { TrackList } from "@/components/audio/TrackList"
import { missingTrack, trackTitle, tracks, type Track } from "@/tracks"
import { demoInfo } from "./registry"

const info = demoInfo("/demos/playground")

export function PlaygroundDemo() {
    const [autoplay, setAutoplay] = useState(true)
    const [loop, setLoop] = useState(false)
    const [stream, setStream] = useState(false)
    const [initialVolume, setInitialVolume] = useState(1)
    const [initialRate, setInitialRate] = useState(1)
    const [lastEvent, setLastEvent] = useState<string>("—")

    const { load, ...player } = useAudioPlayer()

    const handleSelect = (track: Track) => {
        load(track.url, {
            autoplay,
            loop,
            stream,
            initialVolume,
            initialRate,
            onload: () => setLastEvent("onload"),
            onplay: () => setLastEvent("onplay"),
            onpause: () => setLastEvent("onpause"),
            onstop: () => setLastEvent("onstop"),
            onend: () => setLastEvent("onend")
        })
    }

    return (
        <>
            <PageHeader title={info.title} description={info.description} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
                <div className="flex flex-col gap-6">
                    <Panel title="Load options" description="Applied the next time a track loads.">
                        <div className="flex flex-col gap-5">
                            <Field label="Autoplay" htmlFor="autoplay" inline>
                                <Switch id="autoplay" checked={autoplay} onCheckedChange={setAutoplay} />
                            </Field>
                            <Field label="Loop" htmlFor="loop" inline>
                                <Switch id="loop" checked={loop} onCheckedChange={setLoop} />
                            </Field>
                            <Field label="Stream" htmlFor="stream" hint="Play while downloading" inline>
                                <Switch id="stream" checked={stream} onCheckedChange={setStream} />
                            </Field>
                            <Field label={`Initial volume · ${Math.round(initialVolume * 100)}%`}>
                                <Slider
                                    aria-label="Initial volume"
                                    min={0}
                                    max={1}
                                    step={0.01}
                                    value={[initialVolume]}
                                    onValueChange={([value]) => setInitialVolume(value)}
                                />
                            </Field>
                            <Field label="Initial rate">
                                <RateControl rate={initialRate} onChange={setInitialRate} />
                            </Field>
                        </div>
                    </Panel>

                    <Panel title="Tracks">
                        <TrackList
                            tracks={[...tracks, missingTrack]}
                            selectedUrl={player.src}
                            isPlaying={player.isPlaying}
                            onSelect={handleSelect}
                        />
                    </Panel>
                </div>

                <div className="flex flex-col gap-6">
                    {player.error && (
                        <Callout variant="error">
                            <strong>{player.error}</strong>
                            <span>The selected file could not be loaded. Pick another track.</span>
                        </Callout>
                    )}

                    {player.src && !player.error ? (
                        <PlayerCard
                            player={player}
                            title={trackTitle(player.src)}
                            subtitle={player.isLoading ? "Loading…" : player.player?.engineKind === "stream" ? "Streaming" : "Buffered"}
                            actions={
                                <>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={!player.isReady}
                                        onClick={() => player.fade(player.volume, 0, 3000)}
                                    >
                                        Fade out (3s)
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={!player.isReady}
                                        onClick={() => player.fade(player.volume, 1, 3000)}
                                    >
                                        Fade in (3s)
                                    </Button>
                                </>
                            }
                        />
                    ) : (
                        !player.error && (
                            <Panel className="grid min-h-48 place-items-center text-center text-muted-foreground">
                                Pick a track to load it with the options on the left.
                            </Panel>
                        )
                    )}

                    <Panel
                        title="Player state"
                        description="The values returned by useAudioPlayer, updated as the audio changes."
                        action={<Badge variant="accent">last callback: {lastEvent}</Badge>}
                    >
                        <StateInspector state={player} />
                    </Panel>
                </div>
            </div>
        </>
    )
}
