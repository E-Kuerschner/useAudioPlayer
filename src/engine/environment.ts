/** True when running in a browser-like environment (false during SSR) */
export const isBrowser = (): boolean =>
    typeof window !== "undefined" && typeof document !== "undefined"

/** Monotonic clock in milliseconds */
export const now = (): number =>
    typeof performance !== "undefined" ? performance.now() : Date.now()

export const clamp = (value: number, min: number, max: number): number =>
    Math.min(Math.max(value, min), max)
