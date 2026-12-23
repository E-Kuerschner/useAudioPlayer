import { Loader2, Pause, Play, Square } from "lucide-react"
import { Button } from "@/components/ui/button"

type Props = {
    isPlaying: boolean
    onPlayPause: () => void
    onStop: () => void
    disabled?: boolean
    loading?: boolean
}

/** Primary play/pause button with a secondary stop button */
export function TransportControls({ isPlaying, onPlayPause, onStop, disabled, loading }: Props) {
    return (
        <div className="flex items-center gap-2">
            <Button
                size="icon"
                className="size-12 rounded-full [&_svg]:size-5"
                disabled={disabled || loading}
                onClick={onPlayPause}
                aria-label={isPlaying ? "Pause" : "Play"}
            >
                {loading ? (
                    <Loader2 className="animate-spin" />
                ) : isPlaying ? (
                    <Pause />
                ) : (
                    <Play className="translate-x-px" />
                )}
            </Button>
            <Button
                size="icon"
                variant="ghost"
                className="rounded-full"
                disabled={disabled || loading}
                onClick={onStop}
                aria-label="Stop"
            >
                <Square />
            </Button>
        </div>
    )
}
