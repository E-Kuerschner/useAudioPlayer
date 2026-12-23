import type { HTMLAttributes } from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium [&_svg]:size-3",
    {
        variants: {
            variant: {
                neutral: "bg-secondary text-secondary-foreground",
                accent: "bg-accent text-accent-foreground",
                success: "bg-success/15 text-success",
                destructive: "bg-destructive/15 text-destructive",
                live: "bg-destructive text-destructive-foreground"
            }
        },
        defaultVariants: { variant: "neutral" }
    }
)

type Props = HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>

export function Badge({ className, variant, ...props }: Props) {
    return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
