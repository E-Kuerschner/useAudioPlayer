import { useEffect, useState } from "react"
import { useAudioPlayer } from "react-use-audio-player"
import { Slider } from "@/components/ui/slider"
import { PageHeader } from "@/components/site/PageHeader"
import { Panel } from "@/components/site/Panel"
import { TransportControls } from "@/components/audio/TransportControls"
import { cn } from "@/lib/utils"
import { tracks } from "@/tracks"
import { demoInfo } from "./registry"

const info = demoInfo("/demos/crossfader")
const deckA = tracks[2]
const deckB = tracks[0]

/** Equal-power crossfade keeps perceived loudness constant across the slider */
const gains = (mix: number) => ({
    a: Math.cos((mix * Math.PI) / 2),
    b: Math.sin((mix * Math.PI) / 2)
})

export function CrossfaderDemo() {
    const [mix, setMix] = useState(0.5)
    const { load: loadA, ...a } = useAudioPlayer()
    const { load: loadB, ...b } = useAudioPlayer()

    useEffect(() => {
        const initial = gains(0.5)
        loadA(deckA.url, { initialVolume: initial.a, loop: true })
        loadB(deckB.url, { initialVolume: initial.b, loop: true })
    }, [loadA, loadB])

    const handleMix = (value: number) => {
        setMix(value)
        const next = gains(value)
        a.setVolume(next.a)
        b.setVolume(next.b)
    }

    const ready = a.isReady && b.isReady

    return (
        <>
            <PageHeader title={info.title} description={info.description} />

            <Panel className="flex flex-col gap-8">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Deck label="Deck A" title={deckA.title} level={a.volume} active={mix < 0.5} />
                    <Deck label="Deck B" title={deckB.title} level={b.volume} active={mix > 0.5} />
                </div>

                <div className="flex flex-col items-center gap-6">
                    <div className="flex w-full max-w-md items-center gap-4 text-sm font-medium">
                        <span>A</span>
                        <Slider
                            aria-label="Crossfader"
                            min={0}
                            max={1}
                            step={0.01}
                            value={[mix]}
                            onValueChange={([value]) => handleMix(value)}
                            disabled={!ready}
                        />
                        <span>B</span>
                    </div>
                    <TransportControls
                        isPlaying={a.isPlaying}
                        loading={!ready}
                        onPlayPause={() => {
                            a.togglePlayPause()
                            b.togglePlayPause()
                        }}
                        onStop={() => {
                            a.stop()
                            b.stop()
                        }}
                    />
                </div>
            </Panel>
        </>
    )
}

function Deck({ label, title, level, active }: { label: string; title: string; level: number; active: boolean }) {
    return (
        <div className={cn("flex flex-col gap-3 rounded-lg border p-4 transition-colors", active && "border-primary/40 bg-accent/40")}>
            <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-muted-foreground">{label}</span>
                <span className="tabular-nums text-muted-foreground">{Math.round(level * 100)}%</span>
            </div>
            <p className="font-semibold">{title}</p>
            <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                <div className="h-full rounded-full bg-primary transition-[width] duration-150" style={{ width: `${level * 100}%` }} />
            </div>
        </div>
    )
}
