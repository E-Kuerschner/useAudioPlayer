import { Link } from "react-router-dom"
import { ArrowRight } from "lucide-react"
import { demos } from "./registry"

/** Grid of cards linking to every demo */
export function DemoCards() {
    return (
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
    )
}
