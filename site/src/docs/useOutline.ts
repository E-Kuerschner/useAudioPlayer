import { useEffect, useState, type RefObject } from "react"

export type OutlineItem = { id: string; text: string; level: 2 | 3 }

/** Collects the h2/h3 headings rendered inside `container` to build an "On this page" outline */
export function useOutline(container: RefObject<HTMLElement | null>, key: unknown) {
    const [items, setItems] = useState<OutlineItem[]>([])
    const [activeId, setActiveId] = useState<string | null>(null)

    useEffect(() => {
        const root = container.current
        if (!root) return

        const collect = () => {
            const headings = [...root.querySelectorAll<HTMLElement>("h2[id], h3[id]")]
            setItems(
                headings.map((heading) => ({
                    id: heading.id,
                    text: heading.textContent ?? "",
                    level: heading.tagName === "H2" ? 2 : 3
                }))
            )
            return headings
        }

        // content is lazy loaded, so watch for it to appear
        let observer: IntersectionObserver | null = null
        const observe = () => {
            observer?.disconnect()
            const headings = collect()
            observer = new IntersectionObserver(
                (entries) => {
                    const visible = entries.find((entry) => entry.isIntersecting)
                    if (visible) setActiveId(visible.target.id)
                },
                { rootMargin: "-80px 0px -70% 0px" }
            )
            headings.forEach((heading) => observer?.observe(heading))
        }

        observe()
        const mutations = new MutationObserver(observe)
        mutations.observe(root, { childList: true, subtree: true })

        return () => {
            mutations.disconnect()
            observer?.disconnect()
        }
    }, [container, key])

    return { items, activeId }
}
