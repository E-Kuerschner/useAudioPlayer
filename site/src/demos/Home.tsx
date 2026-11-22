import { Link } from "react-router-dom"
import { ArrowRight, BookOpen } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Snippet } from "@/snippets/Snippet"
import Install from "@/snippets/install.mdx"
import Quickstart from "@/snippets/quickstart.mdx"
import { DemoCards } from "./DemoCards"

const features = [
    { title: "State that stays in sync", body: "isPlaying, duration, volume and more re-render your UI whenever the audio changes." },
    { title: "Zero dependencies", body: "A small engine built on the browser's Web Audio API. About 7 KB gzipped." },
    { title: "Streams and long files", body: "Start playback while audio downloads with a single option." },
    { title: "Typed, with an escape hatch", body: "Written in TypeScript, with direct access to the underlying sound when you need it." }
]

export function Home() {
    return (
        <div className="flex flex-col gap-16">
            <section className="flex flex-col gap-6 pt-6">
                <Link to="/docs/migrating-to-v5" className="w-fit">
                    <Badge variant="accent" className="transition-colors hover:bg-primary hover:text-primary-foreground">
                        v5 is here: zero dependencies, built on Web Audio
                        <ArrowRight />
                    </Badge>
                </Link>
                <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
                    Custom audio controls, always in sync with React.
                </h1>
                <p className="max-w-2xl text-lg text-muted-foreground">
                    <code className="font-mono text-foreground">useAudioPlayer</code> gives you
                    playback state and controls for any sound. Build your own UI and let the hook
                    keep it in sync.
                </p>
                <div className="flex flex-wrap gap-3">
                    <Button asChild size="lg">
                        <Link to="/docs/introduction">
                            <BookOpen /> Get started
                        </Link>
                    </Button>
                    <Button asChild size="lg" variant="outline">
                        <Link to="/demos">Try the demos</Link>
                    </Button>
                </div>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                    <div className="h-fit">
                        <Snippet content={Install} />
                    </div>
                    <Snippet content={Quickstart} />
                </div>
            </section>

            <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {features.map((feature) => (
                    <div key={feature.title} className="flex flex-col gap-2">
                        <h2 className="font-semibold">{feature.title}</h2>
                        <p className="text-sm text-muted-foreground">{feature.body}</p>
                    </div>
                ))}
            </section>

            <section className="flex flex-col gap-6">
                <h2 className="text-2xl font-semibold tracking-tight">Interactive demos</h2>
                <DemoCards />
            </section>
        </div>
    )
}
