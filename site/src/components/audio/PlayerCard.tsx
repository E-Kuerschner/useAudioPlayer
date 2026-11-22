import type { ReactNode } from "react"
import { Repeat } from "lucide-react"
import type { AudioPlayer } from "react-use-audio-player"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/site/Panel"
import { cn } from "@/lib/utils"
import { RateControl } from "./RateControl"
import { SeekBar } from "./SeekBar"
import { TransportControls } from "./TransportControls"
import { VolumeControl } from "./VolumeControl"

type Props = {
    player: Omit<AudioPlayer, "load">
    title: string
    subtitle?: string
    /** Extra actions shown in the footer, e.g. fade buttons */
    actions?: ReactNode
}

/** A complete player UI driven by an AudioPlayer from useAudioPlayer */
export function PlayerCard({ player, title, subtitle, actions }: Props) {
    const disabled = !player.isReady

    return (
        <Panel className="flex flex-col gap-5">
            <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <p className="truncate text-lg font-semibold">{title}</p>
                    {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
                </div>
                <Button
                    size="icon"
                    variant="ghost"
                    onClick={player.toggleLoop}
                    disabled={disabled}
                    aria-label="Loop"
                    aria-pressed={player.isLooping}
                    className={cn(player.isLooping && "bg-accent text-accent-foreground")}
                >
                    <Repeat />
                </Button>
            </div>

            <SeekBar
                duration={player.duration}
                getPosition={player.getPosition}
                onSeek={player.seek}
                disabled={disabled}
            />

            <div className="flex flex-wrap items-center justify-between gap-4">
                <TransportControls
                    isPlaying={player.isPlaying}
                    onPlayPause={player.togglePlayPause}
                    onStop={player.stop}
                    loading={player.isLoading}
                    disabled={disabled}
                />
                <VolumeControl
                    volume={player.volume}
                    onVolumeChange={player.setVolume}
                    isMuted={player.isMuted}
                    onToggleMute={player.toggleMute}
                    disabled={disabled}
                />
                <RateControl rate={player.rate} onChange={player.setRate} disabled={disabled} />
            </div>

            {actions && <div className="flex flex-wrap gap-2 border-t pt-4">{actions}</div>}
        </Panel>
    )
}
