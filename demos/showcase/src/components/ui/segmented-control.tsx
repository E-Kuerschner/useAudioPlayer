import { cn } from "@/lib/utils"

type Option<T extends string | number> = { value: T; label: string }

type Props<T extends string | number> = {
    label: string
    options: ReadonlyArray<Option<T>>
    value: T
    onChange: (value: T) => void
    disabled?: boolean
    className?: string
}

/** A compact single-choice control, styled as a row of connected buttons */
export function SegmentedControl<T extends string | number>({
    label,
    options,
    value,
    onChange,
    disabled,
    className
}: Props<T>) {
    return (
        <div
            role="radiogroup"
            aria-label={label}
            className={cn(
                "inline-flex rounded-lg bg-secondary p-1 text-sm",
                disabled && "pointer-events-none opacity-50",
                className
            )}
        >
            {options.map((option) => {
                const selected = option.value === value
                return (
                    <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            "rounded-md px-3 py-1 font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            selected
                                ? "bg-card text-foreground shadow-sm"
                                : "text-muted-foreground hover:text-foreground"
                        )}
                    >
                        {option.label}
                    </button>
                )
            })}
        </div>
    )
}
