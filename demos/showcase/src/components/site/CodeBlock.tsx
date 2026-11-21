import { useState } from "react"
import { Check, Copy } from "lucide-react"
import { cn } from "@/lib/utils"

type Props = { code: string; className?: string }

/** Monospace code with a copy button */
export function CodeBlock({ code, className }: Props) {
    const [copied, setCopied] = useState(false)

    const copy = async () => {
        await navigator.clipboard.writeText(code)
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
    }

    return (
        <div
            className={cn(
                "group relative rounded-[var(--radius)] border bg-secondary/60",
                className
            )}
        >
            <pre className="overflow-x-auto p-4 pr-12 font-mono text-[13px] leading-relaxed">
                <code>{code}</code>
            </pre>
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
