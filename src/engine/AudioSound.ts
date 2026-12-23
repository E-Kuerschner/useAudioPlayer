import { canPlayFormat, resolveFormat } from "./codecs"
import { createPlaybackEngine } from "./createPlaybackEngine"
import { clamp, isBrowser } from "./environment"
import { AudioError, FetchBlockedError } from "./errors"
import { EventEmitter } from "./EventEmitter"
import { LinearRamp } from "./LinearRamp"
import type {
    EngineSettings,
    PlaybackEngine,
    PlaybackEngineDelegate,
    PlaybackEngineKind
} from "./PlaybackEngine"

export type LoadState = "unloaded" | "loading" | "loaded"

export interface AudioSoundOptions {
    /** URL of the audio resource */
    src: string
    /** Format hint (e.g. "mp3") used to check codec support when the src has no file extension */
    format?: string
    /**
     * Start playing while the audio downloads instead of decoding the whole file first.
     * Required for live streams; recommended for long files. Defaults to false
     */
    stream?: boolean
    /** Begin playback as soon as the audio has loaded */
    autoplay?: boolean
    loop?: boolean
    /** Initial volume between 0 and 1. Defaults to 1 */
    volume?: number
    muted?: boolean
    /** Initial playback rate. Defaults to 1 */
    rate?: number
}

/** Events emitted by an AudioSound and the arguments passed to their listeners */
export interface AudioSoundEvents {
    load: []
    loaderror: [error: AudioError]
    play: []
    playerror: [error: AudioError]
    pause: []
    stop: []
    /** Playback reached the end of the audio. Fires on every iteration when looping */
    end: []
    seek: [position: number]
    volume: [volume: number]
    rate: [rate: number]
    mute: [muted: boolean]
    loop: [loop: boolean]
    /** A fade completed or was interrupted */
    fade: [volume: number]
    unload: []
}

const validRate = (rate: number | undefined): rate is number =>
    typeof rate === "number" && Number.isFinite(rate) && rate > 0

/**
 * A single playable audio resource (Facade over a PlaybackEngine strategy).
 *
 * AudioSound owns the policy shared by every backend:
 *  - the load lifecycle (`unloaded` -> `loading` -> `loaded`)
 *  - deferring play/seek requests made before the audio has loaded (and autoplay)
 *  - fades, including reporting the interpolated volume while a fade is running
 *  - announcing every state change through typed events, so observers never fall out of sync
 *
 * Exposed to consumers as the `player` escape hatch of `useAudioPlayer`.
 */
export class AudioSound extends EventEmitter<AudioSoundEvents> {
    public readonly src: string

    private readonly format: string | null
    private readonly delegate: PlaybackEngineDelegate
    private engine: PlaybackEngine
    private readonly settings: EngineSettings
    private loadStateValue: LoadState = "unloaded"
    private playRequested: boolean
    private pendingSeek: number | null = null
    private pendingPlay: Promise<void> | null = null
    private activeFade: LinearRamp | null = null
    private disposed = false

    constructor(options: AudioSoundOptions) {
        super()
        this.src = options.src
        this.format = resolveFormat(options.src, options.format)
        this.playRequested = options.autoplay ?? false
        this.settings = {
            volume: clamp(options.volume ?? 1, 0, 1),
            muted: options.muted ?? false,
            rate: validRate(options.rate) ? options.rate : 1,
            loop: options.loop ?? false
        }

        this.delegate = {
            onEnded: () => {
                this.playRequested = false
                this.emit("end")
            },
            onLoopBoundary: () => {
                this.emit("end")
                this.emit("play")
            },
            onExternalPause: () => {
                this.playRequested = false
                this.emit("pause")
            },
            onExternalPlay: () => this.emit("play"),
            onMediaError: (error) =>
                this.emit("loaderror", this.toError("load", error))
        }

        this.engine = createPlaybackEngine(
            options.stream ? "stream" : "buffer",
            this.src,
            this.settings,
            this.delegate
        )

        // nothing can be loaded during server side rendering
        if (isBrowser()) void this.load()
    }

    // ----- state -----

    /** How the audio is played: decoded up front (`buffer`) or while it downloads (`stream`) */
    public get engineKind(): PlaybackEngineKind {
        return this.engine.kind
    }

    public get state(): LoadState {
        return this.loadStateValue
    }

    public get isPlaying(): boolean {
        return this.engine.isPlaying
    }

    /** Duration in seconds. 0 until loaded and Infinity for live streams */
    public get duration(): number {
        return this.engine.duration
    }

    /** Current playhead position in seconds */
    public get position(): number {
        if (this.loadStateValue !== "loaded") return this.pendingSeek ?? 0
        return this.engine.position
    }

    /** Current volume. Reports the interpolated value while a fade is running */
    public get volume(): number {
        return this.activeFade?.value ?? this.settings.volume
    }

    public get rate(): number {
        return this.settings.rate
    }

    public get muted(): boolean {
        return this.settings.muted
    }

    public get loop(): boolean {
        return this.settings.loop
    }

    // ----- controls -----

    /** Starts or resumes playback. Called before the audio has loaded, playback begins once it loads */
    public play(): void {
        if (this.disposed) return

        if (this.loadStateValue !== "loaded") {
            this.playRequested = true
            return
        }

        if (this.engine.isPlaying || this.pendingPlay) return

        const request: Promise<void> = this.engine.play().then(
            (started) => {
                if (started) this.emit("play")
            },
            (error: unknown) => {
                this.emit("playerror", this.toError("play", error))
            }
        )
        this.pendingPlay = request
        request.finally(() => {
            if (this.pendingPlay === request) this.pendingPlay = null
        })
    }

    public pause(): void {
        if (this.disposed) return
        this.playRequested = false
        this.pendingPlay = null
        this.finishFade()

        const wasPlaying = this.engine.isPlaying
        this.engine.pause()
        if (wasPlaying) this.emit("pause")
    }

    /** Stops playback and moves the playhead back to the start */
    public stop(): void {
        if (this.disposed) return
        this.playRequested = false
        this.pendingPlay = null
        this.pendingSeek = null
        this.finishFade()

        if (this.loadStateValue !== "loaded") return
        this.engine.stop()
        this.emit("stop")
    }

    /** Moves the playhead to `position` seconds. Ignored for live streams */
    public seek(position: number): void {
        if (this.disposed || !Number.isFinite(position)) return

        if (this.loadStateValue !== "loaded") {
            this.pendingSeek = Math.max(0, position)
            this.emit("seek", this.pendingSeek)
            return
        }

        if (this.duration === Infinity) return

        this.engine.seek(clamp(position, 0, this.duration))
        this.emit("seek", this.engine.position)
    }

    /** Sets the volume (clamped between 0 and 1), cancelling any running fade */
    public setVolume(volume: number): void {
        if (this.disposed || !Number.isFinite(volume)) return
        this.cancelFade()

        this.settings.volume = clamp(volume, 0, 1)
        this.engine.setVolume(this.settings.volume)
        this.emit("volume", this.settings.volume)
    }

    /** Sets the playback rate where 1 is normal speed. Non-positive values are ignored */
    public setRate(rate: number): void {
        if (this.disposed || !validRate(rate)) return
        this.settings.rate = rate
        this.engine.setRate(rate)
        this.emit("rate", rate)
    }

    public setMuted(muted: boolean): void {
        if (this.disposed) return
        this.settings.muted = muted
        this.engine.setMuted(muted)
        this.emit("mute", muted)
    }

    public setLoop(loop: boolean): void {
        if (this.disposed) return
        this.settings.loop = loop
        this.engine.setLoop(loop)
        this.emit("loop", loop)
    }

    /**
     * Linearly fades the volume from `from` to `to` over `durationMs` milliseconds.
     * Emits `fade` when complete. Pausing, stopping or setting the volume ends the fade early,
     * jumping to its target volume (pause/stop) or the newly set volume.
     */
    public fade(from: number, to: number, durationMs: number): void {
        if (this.disposed) return

        if (this.loadStateValue !== "loaded") {
            this.once("load", () => this.fade(from, to, durationMs))
            return
        }

        this.cancelFade()
        const start = clamp(from, 0, 1)
        const end = clamp(to, 0, 1)
        const duration = Math.max(0, durationMs)

        if (duration === 0) {
            this.settings.volume = end
            this.engine.setVolume(end)
            this.emit("volume", end)
            this.emit("fade", end)
            return
        }

        this.settings.volume = start
        this.engine.rampVolume(start, end, duration)
        this.activeFade = new LinearRamp(start, end, duration, {
            onComplete: () => {
                this.activeFade = null
                this.settings.volume = end
                this.engine.setVolume(end)
                this.emit("volume", end)
                this.emit("fade", end)
            }
        })
        this.emit("volume", start)
    }

    /** Stops playback and releases every resource held by the sound. The sound is unusable afterwards */
    public unload(): void {
        if (this.disposed) return
        this.disposed = true
        this.cancelFade()
        this.engine.dispose()
        this.loadStateValue = "unloaded"
        this.emit("unload")
        this.off()
    }

    // ----- internals -----

    private async load() {
        this.loadStateValue = "loading"

        try {
            if (!canPlayFormat(this.format)) {
                throw new Error(
                    `This browser cannot play the "${this.format}" format`
                )
            }
            await this.loadEngine()
        } catch (error) {
            if (this.disposed) return
            this.loadStateValue = "unloaded"
            this.emit("loaderror", this.toError("load", error))
            return
        }

        if (this.disposed) return
        this.loadStateValue = "loaded"

        if (this.pendingSeek !== null) {
            this.engine.seek(clamp(this.pendingSeek, 0, this.duration))
            this.pendingSeek = null
        }

        this.emit("load")

        if (this.playRequested) {
            this.playRequested = false
            this.play()
        }
    }

    private async loadEngine() {
        try {
            await this.engine.load()
        } catch (error) {
            if (this.disposed || !(error instanceof FetchBlockedError)) {
                throw error
            }
            // Most likely a cross-origin server without CORS headers. The page may not read such a file,
            // but a media element may still play it. A genuinely unreachable file simply fails again.
            this.engine.dispose()
            this.engine = createPlaybackEngine(
                "stream",
                this.src,
                this.settings,
                this.delegate
            )
            await this.engine.load()
        }
    }

    /** Ends a running fade at its target volume */
    private finishFade() {
        const fade = this.activeFade
        if (!fade) return

        this.cancelFade()
        this.settings.volume = fade.to
        this.engine.setVolume(fade.to)
        this.emit("volume", fade.to)
        this.emit("fade", fade.to)
    }

    private cancelFade() {
        this.activeFade?.cancel()
        this.activeFade = null
    }

    private toError(kind: "load" | "play", cause: unknown): AudioError {
        if (cause instanceof AudioError) return cause
        const message =
            kind === "load"
                ? "Failed to load audio source"
                : "Failed to play audio source"
        return new AudioError(kind, message, cause)
    }
}
