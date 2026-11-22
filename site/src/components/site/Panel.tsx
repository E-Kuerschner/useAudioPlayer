import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type Props = {
    title?: string
    description?: ReactNode
    /** Content aligned to the right of the title, e.g. an action or badge */
    action?: ReactNode
    className?: string
    children: ReactNode
}

/** The standard surface for grouping content */
export function Panel({ title, description, action, className, children }: Props) {
    return (
        <section
            className={cn(
                "rounded-[var(--radius)] border bg-card p-5 text-card-foreground shadow-sm sm:p-6",
                className
            )}
        >
            {(title || action) && (
                <div className="mb-5 flex items-start justify-between gap-4">
                    <div className="flex flex-col gap-1">
                        {title && <h2 className="font-semibold">{title}</h2>}
                        {description && (
                            <p className="text-sm text-muted-foreground">{description}</p>
                        )}
                    </div>
                    {action}
                </div>
            )}
            {children}
        </section>
    )
}
