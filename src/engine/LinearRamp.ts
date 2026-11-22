import { clamp, now } from "./environment"

interface RampHandlers {
    /** When provided, called on every tick with the interpolated value */
    onUpdate?: (value: number) => void
    /** Called once when the ramp reaches its end value (not called when cancelled) */
    onComplete?: () => void
}

const TICK_MS = 16

/**
 * A cancellable linear interpolation between two values over time.
 * Used to track the logical volume of a fade and to drive fades on media elements,
 * which (unlike GainNodes) have no native automation.
 *
 * Timers are used rather than requestAnimationFrame so fades keep progressing in background tabs.
 */
export class LinearRamp {
    private readonly startedAt = now()
    private timer: ReturnType<typeof setTimeout> | null = null
    private active = true

    constructor(
        public readonly from: number,
        public readonly to: number,
        public readonly durationMs: number,
        private readonly handlers: RampHandlers = {}
    ) {
        if (handlers.onUpdate) {
            this.timer = setInterval(this.tick, TICK_MS)
        } else {
            this.timer = setTimeout(this.complete, Math.max(0, durationMs))
        }
    }

    public get isActive(): boolean {
        return this.active
    }

    /** Progress of the ramp between 0 and 1 */
    public get progress(): number {
        if (this.durationMs <= 0) return 1
        return clamp((now() - this.startedAt) / this.durationMs, 0, 1)
    }

    /** The current interpolated value */
    public get value(): number {
        return this.from + (this.to - this.from) * this.progress
    }

    public cancel(): void {
        this.active = false
        this.clearTimer()
    }

    private readonly tick = () => {
        if (this.progress >= 1) {
            this.complete()
        } else {
            this.handlers.onUpdate?.(this.value)
        }
    }

    private readonly complete = () => {
        if (!this.active) return
        this.active = false
        this.clearTimer()
        this.handlers.onUpdate?.(this.to)
        this.handlers.onComplete?.()
    }

    private clearTimer() {
        if (this.timer !== null) {
            clearInterval(this.timer)
            clearTimeout(this.timer)
            this.timer = null
        }
    }
}
