import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { ChevronLeft } from "lucide-react"

type Props = {
    title: string
    description: ReactNode
    /** Optional badges shown next to the title */
    meta?: ReactNode
}

/** Title block for a demo page, with a breadcrumb back to the demo index */
export function PageHeader({ title, description, meta }: Props) {
    return (
        <div className="mb-8 flex flex-col gap-3">
            <Link
                to="/demos"
                className="group inline-flex w-fit items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
                <ChevronLeft className="size-4 transition-transform group-hover:-translate-x-0.5" />
                All demos
            </Link>
            <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
                {meta}
            </div>
            <p className="max-w-2xl text-muted-foreground">{description}</p>
        </div>
    )
}
