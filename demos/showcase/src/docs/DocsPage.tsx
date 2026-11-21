import { Suspense, lazy, useMemo, useRef } from "react"
import { Link, Navigate, NavLink, useParams } from "react-router-dom"
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { docPages, docSections } from "./registry"
import { mdxComponents } from "./mdxComponents"
import { useOutline } from "./useOutline"

export function DocsPage() {
    const { slug } = useParams()
    const index = docPages.findIndex((page) => page.slug === slug)
    const page = docPages[index]
    const articleRef = useRef<HTMLElement>(null)
    const { items, activeId } = useOutline(articleRef, slug)

    const Content = useMemo(() => (page ? lazy(page.load) : null), [page])

    if (!page || !Content) return <Navigate to="/docs/introduction" replace />

    const previous = docPages[index - 1]
    const next = docPages[index + 1]

    return (
        <div className="grid grid-cols-1 gap-6 lg:gap-10 lg:grid-cols-[13rem_minmax(0,1fr)] xl:grid-cols-[13rem_minmax(0,1fr)_12rem]">
            <aside className="lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)] lg:overflow-y-auto">
                {/* small screens: a collapsible menu so content stays above the fold */}
                <details key={slug} className="group rounded-[var(--radius)] border bg-card lg:hidden">
                    <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
                        <span>
                            <span className="text-muted-foreground">Docs / </span>
                            {page.title}
                        </span>
                        <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="border-t p-3">
                        <DocsNav />
                    </div>
                </details>
                <div className="hidden lg:block">
                    <DocsNav />
                </div>
            </aside>

            <div className="min-w-0">
                <header className="mb-8 border-b pb-6">
                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{page.title}</h1>
                    <p className="mt-3 text-lg text-muted-foreground">{page.description}</p>
                </header>

                <article ref={articleRef}>
                    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-secondary/50" />}>
                        <Content components={mdxComponents} />
                    </Suspense>
                </article>

                <nav className="mt-16 grid grid-cols-2 gap-4 border-t pt-6 text-sm">
                    {previous ? (
                        <PagerLink to={previous.slug} label="Previous" title={previous.title} direction="previous" />
                    ) : (
                        <span />
                    )}
                    {next && <PagerLink to={next.slug} label="Next" title={next.title} direction="next" />}
                </nav>
            </div>

            <aside className="hidden xl:block">
                {items.length > 0 && (
                    <nav className="sticky top-20 text-sm">
                        <p className="mb-3 font-semibold">On this page</p>
                        <ul className="space-y-2 border-l">
                            {items.map((item) => (
                                <li key={item.id}>
                                    <a
                                        href={`#${item.id}`}
                                        className={cn(
                                            "-ml-px block border-l border-transparent py-0.5 text-muted-foreground transition-colors hover:text-foreground",
                                            item.level === 2 ? "pl-3" : "pl-6",
                                            item.id === activeId && "border-primary text-foreground"
                                        )}
                                    >
                                        {item.text}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </nav>
                )}
            </aside>
        </div>
    )
}

function DocsNav() {
    return (
        <nav className="flex flex-col gap-6 text-sm">
            {docSections.map((section) => (
                <div key={section.title}>
                    <p className="mb-2 px-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {section.title}
                    </p>
                    <ul className="flex flex-col gap-0.5">
                        {section.pages.map((page) => (
                            <li key={page.slug}>
                                <NavLink
                                    to={`/docs/${page.slug}`}
                                    className={({ isActive }) =>
                                        cn(
                                            "block rounded-md px-2.5 py-1.5 transition-colors",
                                            isActive
                                                ? "bg-accent font-medium text-accent-foreground"
                                                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                                        )
                                    }
                                >
                                    {page.title}
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </nav>
    )
}

function PagerLink({ to, label, title, direction }: { to: string; label: string; title: string; direction: "previous" | "next" }) {
    const Icon = direction === "previous" ? ChevronLeft : ChevronRight
    return (
        <Link
            to={`/docs/${to}`}
            className={cn(
                "group flex flex-col gap-1 rounded-[var(--radius)] border p-4 transition-colors hover:border-primary/40",
                direction === "next" && "col-start-2 items-end text-right"
            )}
        >
            <span className="text-muted-foreground">{label}</span>
            <span className="flex items-center gap-1 font-medium">
                {direction === "previous" && <Icon className="size-4" />}
                {title}
                {direction === "next" && <Icon className="size-4" />}
            </span>
        </Link>
    )
}
