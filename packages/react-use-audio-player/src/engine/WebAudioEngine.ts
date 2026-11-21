import { audioBufferRegistry } from "./AudioBufferRegistry"
import { audioContextManager } from "./AudioContextManager"
import { clamp } from "./environment"
import { PlayheadClock } from "./PlayheadClock"
import type {
    EngineSettings,
    PlaybackEngine,
    PlaybackEngineDelegate
} from "./PlaybackEngine"

/** Loop-boundary timers that would fire sooner than this are treated as already past the boundary */
const LOOP_BOUNDARY_TOLERANCE_S = 0.05

/**
 * Plays fully decoded audio through the Web Audio API.
 *
 * Graph: AudioBufferSourceNode -> GainNode (volume) -> GainNode (mute) -> destination
 *
 * Source nodes are single-use, so a new one is created every time playback (re)starts.
 * Keeping volume and mute on separate gain nodes lets fades continue untouched while muted.
 */
export class WebAudioEngine implements PlaybackEngine {
    public readonly kind = "webaudio"

    private context: AudioContext | null = null
    private buffer: AudioBuffer | null = null
    private source: AudioBufferSourceNode | null = null
    private volumeNode: GainNode | null = null
    private muteNode: GainNode | null = null
    private readonly clock = new PlayheadClock(
        () => this.context?.currentTime ?? 0
    )

    private bufferAcquired = false
    private disposed = false
    private playToken = 0
    private cancelPendingPlay: (() => void) | null = null
    private loopTimer: ReturnType<typeof setTimeout> | null = null

    constructor(
        private readonly src: string,
        private readonly settings: EngineSettings,
        private readonly delegate: PlaybackEngineDelegate
    ) {
        this.clock.setRate(settings.rate)
        this.clock.setLoop(settings.loop)
    }

    public get duration(): number {
        return this.buffer?.duration ?? 0
    }

    public get isPlaying(): boolean {
        return this.source !== null
    }

    public get position(): number {
        return this.clock.position
    }

    public async load(): Promise<void> {
        const context = audioContextManager.getContext()
        this.context = context

        this.volumeNode = context.createGain()
        this.muteNode = context.createGain()
        this.volumeNode.gain.value = this.settings.volume
        this.muteNode.gain.value = this.settings.muted ? 0 : 1
        this.volumeNode.connect(this.muteNode)
        this.muteNode.connect(context.destination)

        this.bufferAcquired = true
        let buffer: AudioBuffer
        try {
            buffer = await audioBufferRegistry.acquire(this.src, context)
        } catch (error) {
            // failed entries are evicted by the registry; never release a reference we don't hold
            this.bufferAcquired = false
            throw error
        }
        if (this.disposed) return

        this.buffer = buffer
        this.clock.duration = buffer.duration
    }

    public play(): Promise<boolean> {
        const token = ++this.playToken

        return new Promise<boolean>((resolve, reject) => {
            this.cancelPendingPlay = () => resolve(false)

            audioContextManager.resume().then(() => {
                if (token !== this.playToken || this.disposed) {
                    resolve(false)
                    return
                }

                this.cancelPendingPlay = null
                try {
                    this.startSource(this.clock.position)
                    resolve(true)
                } catch (error) {
                    reject(error)
                }
            }, reject)
        })
    }

    public pause(): void {
        this.cancelPlayRequest()
        if (!this.source) return

        this.clock.pause()
        this.stopSource()
    }

    public stop(): void {
        this.cancelPlayRequest()
        this.stopSource()
        this.clock.pause()
        this.clock.seek(0)
    }

    public seek(position: number): void {
        const target = clamp(position, 0, this.duration)

        if (this.source) {
            this.stopSource()
            this.startSource(target)
        } else {
            this.clock.seek(target)
        }
    }

    public setVolume(volume: number): void {
        this.settings.volume = volume
        const gain = this.volumeNode?.gain
        if (!gain || !this.context) return

        // explicit automation is required; assigning gain.value is ignored while a ramp is scheduled
        gain.cancelScheduledValues(this.context.currentTime)
        gain.setValueAtTime(volume, this.context.currentTime)
    }

    public rampVolume(from: number, to: number, durationMs: number): void {
        this.settings.volume = to
        const gain = this.volumeNode?.gain
        if (!gain || !this.context) return

        const start = this.context.currentTime
        gain.cancelScheduledValues(start)
        gain.setValueAtTime(from, start)
        gain.linearRampToValueAtTime(to, start + durationMs / 1000)
    }

    public setMuted(muted: boolean): void {
        this.settings.muted = muted
        if (this.muteNode && this.context) {
            this.muteNode.gain.setValueAtTime(
                muted ? 0 : 1,
                this.context.currentTime
            )
        }
    }

    public setRate(rate: number): void {
        this.settings.rate = rate
        this.clock.setRate(rate)
        if (this.source && this.context) {
            this.source.playbackRate.setValueAtTime(
                rate,
                this.context.currentTime
            )
        }
        this.scheduleLoopBoundary()
    }

    public setLoop(loop: boolean): void {
        this.settings.loop = loop
        this.clock.setLoop(loop)
        if (this.source) this.source.loop = loop
        this.scheduleLoopBoundary()
    }

    public dispose(): void {
        if (this.disposed) return
        this.disposed = true

        this.cancelPlayRequest()
        this.stopSource()
        this.volumeNode?.disconnect()
        this.muteNode?.disconnect()
        this.volumeNode = null
        this.muteNode = null
        this.buffer = null

        if (this.bufferAcquired) {
            audioBufferRegistry.release(this.src)
            this.bufferAcquired = false
        }
    }

    private startSource(offset: number) {
        const { context, buffer, volumeNode } = this
        if (!context || !buffer || !volumeNode) {
            throw new Error("Cannot start playback before audio has loaded")
        }

        let startAt = clamp(offset, 0, buffer.duration)
        if (this.settings.loop && startAt >= buffer.duration) startAt = 0

        const source = context.createBufferSource()
        source.buffer = buffer
        source.loop = this.settings.loop
        source.playbackRate.value = this.settings.rate
        source.connect(volumeNode)
        source.onended = () => this.handleSourceEnded(source)
        source.start(0, startAt)

        this.source = source
        this.clock.seek(startAt)
        this.clock.start()
        this.scheduleLoopBoundary()
    }

    /** Stops the current source without treating it as a natural end */
    private stopSource() {
        this.clearLoopTimer()
        const source = this.source
        if (!source) return

        this.source = null
        source.onended = null
        try {
            source.stop()
        } catch {
            // already stopped
        }
        source.disconnect()
    }

    private handleSourceEnded(source: AudioBufferSourceNode) {
        // ignore sources that were replaced (seek) or stopped programmatically
        if (source !== this.source) return

        this.source = null
        source.disconnect()
        this.clearLoopTimer()
        this.clock.pause()
        this.clock.seek(0)
        this.delegate.onEnded()
    }

    /**
     * A looping source never fires `ended`, so a timer is used to report each loop boundary.
     * This preserves the "end fires on every loop" semantics consumers rely on (e.g. the onend callback).
     */
    private scheduleLoopBoundary() {
        this.clearLoopTimer()
        if (!this.source || !this.settings.loop || this.duration <= 0) return

        let seconds = this.clock.secondsUntilEnd
        if (seconds < LOOP_BOUNDARY_TOLERANCE_S) {
            seconds += this.duration / this.settings.rate
        }

        this.loopTimer = setTimeout(() => {
            this.loopTimer = null
            if (!this.source || !this.settings.loop) return
            this.delegate.onLoopBoundary()
            this.scheduleLoopBoundary()
        }, seconds * 1000)
    }

    private clearLoopTimer() {
        if (this.loopTimer !== null) {
            clearTimeout(this.loopTimer)
            this.loopTimer = null
        }
    }

    private cancelPlayRequest() {
        this.playToken++
        this.cancelPendingPlay?.()
        this.cancelPendingPlay = null
    }
}
