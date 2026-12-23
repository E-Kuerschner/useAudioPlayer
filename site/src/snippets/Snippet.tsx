import type { ComponentType } from "react"
import type { MDXProps } from "mdx/types"
import { mdxComponents } from "@/docs/mdxComponents"

/** Renders an MDX code snippet (highlighted at build time) with the site's code styling */
export function Snippet({ content: Content }: { content: ComponentType<MDXProps> }) {
    return <Content components={mdxComponents} />
}
