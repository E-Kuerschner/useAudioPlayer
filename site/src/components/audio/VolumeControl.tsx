import { Volume1, Volume2, VolumeX } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { cn } from "@/lib/utils"

type Props = {
    volume: number
    onVolumeChange: (volume: number) => void
    isMuted?: boolean
    onToggleMute?: () => void
    disabled?: boolean
    className?: string
}

/** Mute toggle (optional) and volume slider */
export function VolumeControl({
    volume,
    onVolumeChange,
    isMuted = false,
    onToggleMute,
    disabled,
    className
}: Props) {
    const Icon = isMuted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2

    return (
        <div className={cn("flex items-center gap-2", className)}>
            {onToggleMute ? (
                <Button
                    size="icon"
                    variant="ghost"
                    className="size-9 shrink-0"
                    onClick={onToggleMute}
                    disabled={disabled}
                    aria-label={isMuted ? "Unmute" : "Mute"}
                    aria-pressed={isMuted}
                >
                    <Icon />
                </Button>
            ) : (
                <Icon className="size-4 shrink-0 text-muted-foreground" />
            )}
            <Slider
                aria-label="Volume"
                min={0}
                max={1}
                step={0.01}
                value={[volume]}
                onValueChange={([value]) => onVolumeChange(value)}
                disabled={disabled}
                className={cn("w-28", isMuted && "opacity-50")}
            />
        </div>
    )
}
