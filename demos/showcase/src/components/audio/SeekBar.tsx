import { Slider } from "@/components/ui/slider"
import { formatTime } from "./formatTime"
import { usePlaybackPosition } from "./usePlaybackPosition"

type Props = {
    duration: number
    getPosition: () => number
    onSeek: (seconds: number) => void
    disabled?: boolean
}

/** Playhead slider with elapsed and total time */
export function SeekBar({ duration, getPosition, onSeek, disabled }: Props) {
    const position = usePlaybackPosition(getPosition)

    return (
        <div className="flex items-center gap-3 text-xs tabular-nums text-muted-foreground">
            <span className="w-10 text-right">{formatTime(position)}</span>
            <Slider
                aria-label="Seek"
                min={0}
                max={duration || 1}
                step={0.1}
                value={[Math.min(position, duration)]}
                onValueChange={([value]) => onSeek(value)}
                disabled={disabled || !duration}
                className="flex-1"
            />
            <span className="w-10">{formatTime(duration)}</span>
        </div>
    )
}
