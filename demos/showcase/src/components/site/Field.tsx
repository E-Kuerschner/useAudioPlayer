import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type Props = {
    label: string
    htmlFor?: string
    hint?: string
    /** Place the control beside the label instead of below it */
    inline?: boolean
    children: ReactNode
}

/** A labelled form control */
export function Field({ label, htmlFor, hint, inline, children }: Props) {
    return (
        <div
            className={cn(
                "flex gap-2",
                inline ? "items-center justify-between" : "flex-col"
            )}
        >
            <div className="flex flex-col">
                <label htmlFor={htmlFor} className="text-sm font-medium">
                    {label}
                </label>
                {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
            </div>
            {children}
        </div>
    )
}
