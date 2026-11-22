import { cn } from "@/lib/utils"

type Props = { state: Record<string, unknown>; className?: string }

const format = (value: unknown): string => {
    if (value === undefined || value === null) return "—"
    if (typeof value === "number") {
        return Number.isInteger(value) || !Number.isFinite(value)
            ? String(value)
            : value.toFixed(2)
    }
    return String(value)
}

/** Live view of the primitive fields of an AudioPlayer, booleans highlighted */
export function StateInspector({ state, className }: Props) {
    const entries = Object.entries(state).filter(
        ([, value]) => typeof value !== "function" && typeof value !== "object"
    )

    return (
        <dl className={cn("grid grid-cols-2 gap-x-6 gap-y-1 font-mono text-[13px] sm:grid-cols-3", className)}>
            {entries.map(([key, value]) => (
                <div key={key} className="flex items-center justify-between gap-2 border-b border-dashed py-1.5">
                    <dt className="text-muted-foreground">{key}</dt>
                    <dd
                        className={cn(
                            "truncate",
                            value === true && "text-success",
                            value === false && "text-muted-foreground/70"
                        )}
                    >
                        {format(value)}
                    </dd>
                </div>
            ))}
        </dl>
    )
}
