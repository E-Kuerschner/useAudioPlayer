import type { ComponentPropsWithoutRef, ReactNode } from "react"
import type { MDXComponents } from "mdx/types"
import { Link } from "react-router-dom"
import { Link2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { CodeBlock } from "@/components/site/CodeBlock"
import { Callout } from "@/components/site/Callout"
import { Badge } from "@/components/ui/badge"

function Heading({ as: Tag, id, className, children }: { as: "h2" | "h3"; id?: string; className: string; children?: ReactNode }) {
    return (
        <Tag id={id} className={cn("group scroll-mt-20", className)}>
            {children}
            {id && (
                <a href={`#${id}`} aria-label="Link to this section" className="ml-2 inline-block align-middle text-muted-foreground opacity-0 transition-opacity hover:text-primary group-hover:opacity-100">
                    <Link2 className="size-4" />
                </a>
            )}
        </Tag>
    )
}

/** Internal links go through the router (keeping the deploy base path); external links open normally */
function Anchor({ href = "", children, ...props }: ComponentPropsWithoutRef<"a">) {
    const className = "font-medium text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary"
    if (href.startsWith("/")) {
        return <Link to={href} className={className}>{children}</Link>
    }
    return <a href={href} className={className} {...props}>{children}</a>
}

/** Maps the elements MDX produces onto the site's design system */
export const mdxComponents: MDXComponents = {
    h1: ({ children }) => <h1 className="mb-3 text-3xl font-bold tracking-tight">{children}</h1>,
    h2: ({ id, children }) => <Heading as="h2" id={id} className="mb-4 mt-12 border-t pt-8 text-2xl font-semibold tracking-tight first:mt-0 first:border-0 first:pt-0">{children}</Heading>,
    h3: ({ id, children }) => <Heading as="h3" id={id} className="mb-3 mt-8 text-lg font-semibold">{children}</Heading>,
    p: ({ children }) => <p className="my-4 leading-7 text-foreground/90 first:mt-0">{children}</p>,
    a: Anchor,
    ul: ({ children }) => <ul className="my-4 ml-5 list-disc space-y-2 leading-7 marker:text-muted-foreground">{children}</ul>,
    ol: ({ children }) => <ol className="my-4 ml-5 list-decimal space-y-2 leading-7 marker:text-muted-foreground">{children}</ol>,
    strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
    hr: () => <hr className="my-10" />,
    blockquote: ({ children }) => <Callout>{children}</Callout>,
    code: ({ className, children }) =>
        // fenced code is styled by its <pre>; only inline code gets the pill style
        className?.includes("language-") ? (
            <code className={className}>{children}</code>
        ) : (
            <code className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">{children}</code>
        ),
    pre: (props) => (
        <CodeBlock>
            <pre {...props} />
        </CodeBlock>
    ),
    table: ({ children }) => (
        <div className="my-6 overflow-x-auto rounded-[var(--radius)] border">
            <table className="w-full border-collapse text-sm">{children}</table>
        </div>
    ),
    thead: ({ children }) => <thead className="bg-secondary/60 text-left">{children}</thead>,
    th: ({ children }) => <th className="whitespace-nowrap px-4 py-2.5 font-semibold">{children}</th>,
    td: ({ children }) => <td className="border-t px-4 py-2.5 align-top [&_code]:whitespace-nowrap">{children}</td>,
    // custom components available in every MDX file without importing them
    Callout,
    Badge
}
