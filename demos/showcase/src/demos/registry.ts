import { Radio, SlidersHorizontal, ListMusic, Blend, type LucideIcon } from "lucide-react"

export type DemoInfo = {
    path: string
    title: string
    description: string
    icon: LucideIcon
}

/** Single source of truth for the demos: drives the header nav, the home page and page headers */
export const demos: DemoInfo[] = [
    {
        path: "/demos/playground",
        title: "Playground",
        description:
            "Choose load options, pick a track, then try every control: seek, loop, fade, mute, volume and rate.",
        icon: SlidersHorizontal
    },
    {
        path: "/demos/declarative",
        title: "Declarative",
        description:
            "Pass the src straight to useAudioPlayer. Changing it stops the current track and loads the next.",
        icon: ListMusic
    },
    {
        path: "/demos/crossfader",
        title: "Crossfader",
        description: "Two independent players mixed with a single slider.",
        icon: Blend
    },
    {
        path: "/demos/streaming",
        title: "Live stream",
        description:
            "Internet radio that starts playing right away, without waiting for a download to finish.",
        icon: Radio
    }
]

export const demoInfo = (path: string): DemoInfo => {
    const demo = demos.find((d) => d.path === path)
    if (!demo) throw new Error(`Unknown demo ${path}`)
    return demo
}
