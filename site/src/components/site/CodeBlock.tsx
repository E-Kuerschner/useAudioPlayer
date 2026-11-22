import { useRef, useState, type ReactNode } from "react"
import { Check, Copy } from "lucide-react"
import { cn } from "@/lib/utils"

type Props = { children: ReactNode; className?: string }

/**
 * Frame for code: a scrollable surface with a copy button.
 * Wraps the highlighted <pre> produced at build time from MDX code fences.
 */
export function CodeBlock({ children, className }: Props) {
    const ref = useRef<HTMLDivElement>(null)
    const [copied, setCopied] = useState(false)

    const copy = async () => {
        await navigator.clipboard.writeText(ref.current?.innerText.trim() ?? "")
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
    }

    return (
        <div
            className={cn(
                "group relative my-5 rounded-[var(--radius)] border bg-secondary/50 first:mt-0 last:mb-0",
                className
            )}
        >
            <div
                ref={ref}
                className="overflow-x-auto p-4 pr-12 font-mono text-[13px] leading-relaxed [&_pre]:!m-0 [&_pre]:!bg-transparent"
            >
                {children}
            </div>
            <button
                type="button"
                onClick={copy}
                aria-label="Copy code"
                className="absolute right-2 top-2 grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-card hover:text-foreground [&_svg]:size-4"
            >
                {copied ? <Check /> : <Copy />}
            </button>
        </div>
    )
}
