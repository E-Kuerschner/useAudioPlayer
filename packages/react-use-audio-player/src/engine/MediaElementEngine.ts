import { clamp } from "./environment"
import { AudioError, isAutoplayBlocked } from "./errors"
import { LinearRamp } from "./LinearRamp"
import type {
    EngineSettings,
    PlaybackEngine,
    PlaybackEngineDelegate
} from "./PlaybackEngine"
import { userGestures } from "./UserGestureObserver"

const MEDIA_ERROR_MESSAGES: Record<number, string> = {
    1: "Fetching the audio was aborted",
    2: "A network error occurred while fetching the audio",
    3: "The audio could not be decoded",
    4: "The audio source is not supported"
}

const describeMediaError = (element: HTMLAudioElement): AudioError => {
    const code = element.error?.code ?? 0
    return new AudioError(
        "load",
        MEDIA_ERROR_MESSAGES[code] ?? "Failed to load audio source",
        element.error
    )
}

/**
 * Plays audio through an HTMLAudioElement (`html5: true`).
 *
 * Unlike the Web Audio engine this begins playback before the whole file has downloaded,
 * which makes it the right choice for large files and live streams (duration === Infinity).
 */
export class MediaElementEngine implements PlaybackEngine {
    public readonly kind = "html5"

    private element: HTMLAudioElement | null = null
    private readonly listeners = new AbortController()
    private playing = false
    private playRequestPending = false
    private playToken = 0
    private cancelPendingPlay: (() => void) | null = null
    private ramp: LinearRamp | null = null
    private knownDuration = 0
    /** Live streams release their source when stopped so they stop downloading */
    private sourceReleased = false
    private disposed = false

    constructor(
        private readonly src: string,
        private readonly settings: EngineSettings,
        private readonly delegate: PlaybackEngineDelegate
    ) {}

    public get duration(): number {
        const duration = this.element?.duration
        if (duration !== undefined && !Number.isNaN(duration)) {
            this.knownDuration = duration
        }
        return this.knownDuration
    }

    public get isPlaying(): boolean {
        return this.playing
    }

    public get position(): number {
        return this.element?.currentTime ?? 0
    }

    public load(): Promise<void> {
        const element = new Audio()
        this.element = element
        element.preload = "auto"
        element.volume = this.settings.volume
        element.muted = this.settings.muted
        this.applyRate(element, this.settings.rate)

        const { signal } = this.listeners
        element.addEventListener("ended", this.handleEnded, { signal })
        element.addEventListener("pause", this.handlePause, { signal })
        element.addEventListener("play", this.handlePlay, { signal })

        return new Promise<void>((resolve, reject) => {
            let loaded = false
            element.addEventListener(
                "loadedmetadata",
                () => {
                    loaded = true
                    this.knownDuration = element.duration
                    resolve()
                },
                { once: true, signal }
            )
            element.addEventListener(
                "error",
                () => {
                    if (this.sourceReleased || this.disposed) return
                    const error = describeMediaError(element)
                    if (loaded) {
                        this.playing = false
                        this.delegate.onMediaError(error)
                    } else {
                        reject(error)
                    }
                },
                { signal }
            )

            element.src = this.src
            element.load()
        })
    }

    public play(): Promise<boolean> {
        const element = this.element
        if (!element) return Promise.resolve(false)

        if (this.sourceReleased) {
            this.sourceReleased = false
            element.src = this.src
            element.load()
        }

        const token = ++this.playToken
        this.playRequestPending = true

        return new Promise<boolean>((resolve, reject) => {
            let settled = false
            let stopWaitingForGesture: (() => void) | null = null

            const settle = (finish: () => void) => {
                if (settled) return
                settled = true
                stopWaitingForGesture?.()
                if (token === this.playToken) {
                    this.playRequestPending = false
                    this.cancelPendingPlay = null
                }
                finish()
            }

            this.cancelPendingPlay = () => settle(() => resolve(false))

            const attempt = () => {
                element.play().then(
                    () =>
                        settle(() => {
                            const current = token === this.playToken
                            if (current) this.playing = true
                            resolve(current)
                        }),
                    (error: unknown) => {
                        if (token !== this.playToken || this.disposed) {
                            settle(() => resolve(false))
                        } else if (isAutoplayBlocked(error)) {
                            // retry from within the next user gesture, mirroring the Web Audio unlock behavior
                            stopWaitingForGesture ??=
                                userGestures.subscribe(attempt)
                        } else {
                            settle(() => reject(error))
                        }
                    }
                )
            }

            attempt()
        })
    }

    public pause(): void {
        this.cancelPlayRequest()
        this.playing = false
        this.element?.pause()
    }

    public stop(): void {
        this.cancelPlayRequest()
        this.playing = false
        const element = this.element
        if (!element) return

        element.pause()
        if (this.duration === Infinity) {
            // stop downloading a live stream; the source is restored on the next play
            this.sourceReleased = true
            element.removeAttribute("src")
            element.load()
        } else {
            element.currentTime = 0
        }
    }

    public seek(position: number): void {
        if (this.element && Number.isFinite(this.duration)) {
            this.element.currentTime = clamp(position, 0, this.duration)
        }
    }

    public setVolume(volume: number): void {
        this.cancelRamp()
        this.settings.volume = volume
        if (this.element) this.element.volume = volume
    }

    public rampVolume(from: number, to: number, durationMs: number): void {
        this.cancelRamp()
        this.settings.volume = to
        this.ramp = new LinearRamp(from, to, durationMs, {
            onUpdate: (volume) => {
                if (this.element) this.element.volume = clamp(volume, 0, 1)
            }
        })
    }

    public setMuted(muted: boolean): void {
        this.settings.muted = muted
        if (this.element) this.element.muted = muted
    }

    public setRate(rate: number): void {
        this.settings.rate = rate
        if (this.element) this.applyRate(this.element, rate)
    }

    public setLoop(loop: boolean): void {
        // looping is handled manually in handleEnded so that `end` is reported on every loop
        this.settings.loop = loop
    }

    public dispose(): void {
        if (this.disposed) return
        this.disposed = true

        this.cancelPlayRequest()
        this.cancelRamp()
        this.listeners.abort()
        this.playing = false

        const element = this.element
        if (element) {
            element.pause()
            element.removeAttribute("src")
            element.load()
            this.element = null
        }
    }

    private readonly handleEnded = () => {
        const element = this.element
        if (!element) return

        if (this.settings.loop) {
            this.delegate.onLoopBoundary()
            element.currentTime = 0
            element.play().catch(() => {
                this.playing = false
                this.delegate.onExternalPause()
            })
            return
        }

        this.playing = false
        element.currentTime = 0
        this.delegate.onEnded()
    }

    /** Detects pauses initiated outside the engine (OS media controls, headphones unplugged, etc.) */
    private readonly handlePause = () => {
        // the element also fires "pause" right before "ended"
        if (!this.playing || this.element?.ended) return
        this.cancelPlayRequest()
        this.playing = false
        this.delegate.onExternalPause()
    }

    /** Detects playback initiated outside the engine (OS media controls, etc.) */
    private readonly handlePlay = () => {
        if (this.playing || this.playRequestPending) return
        this.playing = true
        this.delegate.onExternalPlay()
    }

    private applyRate(element: HTMLAudioElement, rate: number) {
        try {
            // load() resets playbackRate to defaultPlaybackRate, so both must be set
            element.defaultPlaybackRate = rate
            element.playbackRate = rate
        } catch {
            // the browser rejected the rate as out of its supported range
        }
    }

    private cancelRamp() {
        this.ramp?.cancel()
        this.ramp = null
    }

    private cancelPlayRequest() {
        this.playToken++
        this.playRequestPending = false
        this.cancelPendingPlay?.()
        this.cancelPendingPlay = null
    }
}
