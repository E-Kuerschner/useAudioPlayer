import { AudioLines, Music2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Track } from "@/tracks"

type Props = {
    tracks: Track[]
    selectedUrl: string | null
    isPlaying?: boolean
    onSelect: (track: Track) => void
}

/** Selectable list of tracks; the selected track shows an animated indicator while playing */
export function TrackList({ tracks, selectedUrl, isPlaying, onSelect }: Props) {
    return (
        <ul className="flex flex-col gap-1">
            {tracks.map((track) => {
                const selected = track.url === selectedUrl
                const Icon = selected && isPlaying ? AudioLines : Music2
                return (
                    <li key={track.id}>
                        <button
                            type="button"
                            onClick={() => onSelect(track)}
                            aria-current={selected}
                            className={cn(
                                "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                selected
                                    ? "bg-accent font-medium text-accent-foreground"
                                    : "hover:bg-secondary"
                            )}
                        >
                            <Icon
                                className={cn(
                                    "size-4 shrink-0",
                                    selected && isPlaying && "animate-pulse",
                                    !selected && "text-muted-foreground"
                                )}
                            />
                            {track.title}
                        </button>
                    </li>
                )
            })}
        </ul>
    )
}
