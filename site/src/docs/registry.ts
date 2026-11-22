import type { ComponentType } from "react"
import type { MDXProps } from "mdx/types"

type MdxModule = { default: ComponentType<MDXProps> }

export type DocPage = {
    slug: string
    title: string
    description: string
    load: () => Promise<MdxModule>
}

export type DocSection = { title: string; pages: DocPage[] }

/** Table of contents for the documentation. Order here drives the sidebar and the prev/next links */
export const docSections: DocSection[] = [
    {
        title: "Getting started",
        pages: [
            {
                slug: "introduction",
                title: "Introduction",
                description: "What react-use-audio-player is, how to install it and a first example.",
                load: () => import("./content/introduction.mdx")
            },
            {
                slug: "core-concepts",
                title: "Core concepts",
                description: "Players, state and controls: the mental model behind the hook.",
                load: () => import("./content/core-concepts.mdx")
            }
        ]
    },
    {
        title: "Guides",
        pages: [
            {
                slug: "use-audio-player",
                title: "useAudioPlayer",
                description: "Create a player scoped to a component, loading audio imperatively or declaratively.",
                load: () => import("./content/use-audio-player.mdx")
            },
            {
                slug: "sharing-a-player",
                title: "Sharing a player",
                description: "Control one sound from many components with AudioPlayerProvider.",
                load: () => import("./content/sharing-a-player.mdx")
            },
            {
                slug: "loading-audio",
                title: "Loading audio",
                description: "Load options, callbacks, supported formats and handling errors.",
                load: () => import("./content/loading-audio.mdx")
            },
            {
                slug: "streaming",
                title: "Streaming",
                description: "Start playback while audio downloads, for long files and live radio.",
                load: () => import("./content/streaming.mdx")
            },
            {
                slug: "autoplay",
                title: "Autoplay",
                description: "How browser autoplay policies affect playback, and what the player does about it.",
                load: () => import("./content/autoplay.mdx")
            },
            {
                slug: "recipes",
                title: "Recipes",
                description: "Seek bars, loading states, fades, crossfades, error handling and server rendering.",
                load: () => import("./content/recipes.mdx")
            }
        ]
    },
    {
        title: "Reference",
        pages: [
            {
                slug: "audio-player",
                title: "AudioPlayer",
                description: "Every state field and control returned by useAudioPlayer and useAudioPlayerContext.",
                load: () => import("./content/audio-player.mdx")
            },
            {
                slug: "audio-sound",
                title: "AudioSound",
                description: "The escape hatch: the sound behind a player, with its properties, methods and events.",
                load: () => import("./content/audio-sound.mdx")
            }
        ]
    },
    {
        title: "Upgrading",
        pages: [
            {
                slug: "migrating-to-v5",
                title: "Migrating to v5",
                description: "What changed in v5, why, and how to upgrade (including an automated codemod).",
                load: () => import("./content/migrating-to-v5.mdx")
            }
        ]
    }
]

export const docPages = docSections.flatMap((section) => section.pages)
