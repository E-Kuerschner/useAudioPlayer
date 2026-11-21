import type { ReactNode } from "react"
import { Link, NavLink } from "react-router-dom"
import { AudioWaveform, BookOpen, Github } from "lucide-react"
import { cn } from "@/lib/utils"
import { DOCS_URL, GITHUB_URL } from "@/links"

/** The frame shared by every page: header with navigation, content column and footer */
export function SiteShell({ children }: { children: ReactNode }) {
    return (
        <div className="flex min-h-screen flex-col">
            <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
                <div className="mx-auto flex h-14 max-w-5xl items-center gap-6 px-4 sm:px-6">
                    <Link
                        to="/"
                        className="flex items-center gap-2 font-semibold tracking-tight"
                    >
                        <span className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground">
                            <AudioWaveform className="size-4" />
                        </span>
                        <span className="hidden sm:inline">react-use-audio-player</span>
                    </Link>
                    <nav className="flex flex-1 items-center gap-1 text-sm">
                        {[
                            { to: "/docs", label: "Docs" },
                            { to: "/demos", label: "Demos" }
                        ].map((item) => (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                className={({ isActive }) =>
                                    cn(
                                        "rounded-md px-2.5 py-1.5 text-muted-foreground transition-colors hover:text-foreground",
                                        isActive && "bg-secondary text-foreground"
                                    )
                                }
                            >
                                {item.label}
                            </NavLink>
                        ))}
                    </nav>
                    <div className="flex items-center gap-1">
                        <IconLink href={DOCS_URL} label="Documentation">
                            <BookOpen />
                        </IconLink>
                        <IconLink href={GITHUB_URL} label="GitHub repository">
                            <Github />
                        </IconLink>
                    </div>
                </div>
            </header>

            <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
                {children}
            </main>

            <footer className="border-t">
                <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm text-muted-foreground sm:px-6">
                    <span>MIT licensed · Music by ch_tunes</span>
                    <a className="hover:text-foreground" href={GITHUB_URL}>
                        Source on GitHub
                    </a>
                </div>
            </footer>
        </div>
    )
}

function IconLink({
    href,
    label,
    children
}: {
    href: string
    label: string
    children: ReactNode
}) {
    return (
        <a
            href={href}
            aria-label={label}
            title={label}
            className="grid size-9 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground [&_svg]:size-4"
        >
            {children}
        </a>
    )
}
