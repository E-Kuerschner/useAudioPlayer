/**
 * Tracks the playhead of a Web Audio source.
 *
 * AudioBufferSourceNodes do not report their position, so it has to be derived from the
 * context clock: position = anchor + elapsed * rate. Whenever the rate or loop setting changes
 * the clock is re-anchored at the current position so earlier time is not re-scaled.
 *
 * The clock is deliberately free of any Web Audio dependency (it only needs a time source),
 * which keeps the arithmetic easy to reason about and test.
 */
export class PlayheadClock {
    private anchorPosition = 0
    private anchorTime = 0
    private running = false
    private rateValue = 1
    private loopValue = false

    /** Duration of the media in seconds */
    public duration = 0

    /** @param currentTime - returns the current time in seconds */
    constructor(private readonly currentTime: () => number) {}

    public get isRunning(): boolean {
        return this.running
    }

    public get rate(): number {
        return this.rateValue
    }

    public get loop(): boolean {
        return this.loopValue
    }

    /** The current position in seconds */
    public get position(): number {
        if (!this.running) return this.anchorPosition

        const position =
            this.anchorPosition +
            (this.currentTime() - this.anchorTime) * this.rateValue

        if (this.duration <= 0) return position
        if (this.loopValue) return position % this.duration
        return Math.min(position, this.duration)
    }

    /** Real (wall-clock) seconds until the playhead reaches the end of the media */
    public get secondsUntilEnd(): number {
        return Math.max(0, this.duration - this.position) / this.rateValue
    }

    public start(): void {
        if (this.running) return
        this.reanchor()
        this.running = true
    }

    public pause(): void {
        if (!this.running) return
        this.reanchor()
        this.running = false
    }

    public seek(position: number): void {
        this.anchorPosition = position
        this.anchorTime = this.currentTime()
    }

    public setRate(rate: number): void {
        this.reanchor()
        this.rateValue = rate
    }

    public setLoop(loop: boolean): void {
        this.reanchor()
        this.loopValue = loop
    }

    private reanchor() {
        this.anchorPosition = this.position
        this.anchorTime = this.currentTime()
    }
}
