import type { ReactNode } from "react"
import { Info, TriangleAlert } from "lucide-react"
import { cn } from "@/lib/utils"

type Props = { variant?: "info" | "error"; children: ReactNode }

/** An inline message: tips about a demo, or an error reported by the player */
export function Callout({ variant = "info", children }: Props) {
    const Icon = variant === "error" ? TriangleAlert : Info
    return (
        <div
            role={variant === "error" ? "alert" : "note"}
            className={cn(
                "flex gap-3 rounded-[var(--radius)] border p-4 text-sm",
                variant === "error"
                    ? "border-destructive/30 bg-destructive/10 text-destructive"
                    : "border-primary/20 bg-accent text-accent-foreground"
            )}
        >
            <Icon className="mt-0.5 size-4 shrink-0" />
            <div className="flex flex-col gap-1">{children}</div>
        </div>
    )
}
