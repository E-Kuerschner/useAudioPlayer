import { Link } from "react-router-dom"
import { ArrowRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { CodeBlock } from "@/components/site/CodeBlock"
import { demos } from "./registry"

const EXAMPLE = `import { useAudioPlayer } from "react-use-audio-player"

function PlayButton() {
    const { togglePlayPause, isPlaying } = useAudioPlayer("/song.mp3")

    return (
        <button onClick={togglePlayPause}>
            {isPlaying ? "Pause" : "Play"}
        </button>
    )
}`

export function Home() {
    return (
        <div className="flex flex-col gap-16">
            <section className="flex flex-col gap-6 pt-6">
                <Badge variant="accent" className="w-fit">
                    v5 · zero dependencies · Web Audio
                </Badge>
                <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
                    Custom audio controls, always in sync with React.
                </h1>
                <p className="max-w-2xl text-lg text-muted-foreground">
                    <code className="font-mono text-foreground">useAudioPlayer</code> gives you
                    playback state and controls for any sound. Build your own UI and let the hook
                    keep it in sync.
                </p>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                    <CodeBlock code="npm install react-use-audio-player" className="h-fit" />
                    <CodeBlock code={EXAMPLE} />
                </div>
            </section>

            <section className="flex flex-col gap-6">
                <h2 className="text-2xl font-semibold tracking-tight">Interactive demos</h2>
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {demos.map(({ path, title, description, icon: Icon }) => (
                        <li key={path}>
                            <Link
                                to={path}
                                className="group flex h-full flex-col gap-3 rounded-[var(--radius)] border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                            >
                                <span className="grid size-10 place-items-center rounded-lg bg-accent text-accent-foreground">
                                    <Icon className="size-5" />
                                </span>
                                <span className="flex items-center gap-1 font-semibold">
                                    {title}
                                    <ArrowRight className="size-4 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                                </span>
                                <span className="text-sm text-muted-foreground">{description}</span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    )
}
