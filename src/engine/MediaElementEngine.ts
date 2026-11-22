import { audioContextManager } from "./AudioContextManager"
import { clamp } from "./environment"
import { AudioError, isAutoplayBlocked } from "./errors"
import { LinearRamp } from "./LinearRamp"
import { OutputChain } from "./OutputChain"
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

/** Where a media element's decoded audio goes (Strategy) */
interface ElementOutput {
    /** Whether audio flows through the Web Audio graph (and so needs a running AudioContext) */
    readonly usesAudioContext: boolean
    setVolume(volume: number): void
    rampVolume(from: number, to: number, durationMs: number): void
    setMuted(muted: boolean): void
    dispose(): void
}

/** Routes the element into the shared Web Audio output chain. Requires CORS for cross-origin media */
class GraphOutput implements ElementOutput {
    public readonly usesAudioContext = true
    private readonly source: MediaElementAudioSourceNode
    private readonly chain: OutputChain

    constructor(element: HTMLAudioElement, settings: EngineSettings) {
        const context = audioContextManager.getContext()
        this.chain = new OutputChain(context, settings.volume, settings.muted)
        this.source = context.createMediaElementSource(element)
        this.source.connect(this.chain.input)
    }

    public setVolume(volume: number) {
        this.chain.setVolume(volume)
    }

    public rampVolume(from: number, to: number, durationMs: number) {
        this.chain.rampVolume(from, to, durationMs)
    }

    public setMuted(muted: boolean) {
        this.chain.setMuted(muted)
    }

    public dispose() {
        this.source.disconnect()
        this.chain.disconnect()
    }
}

/**
 * Fallback for cross-origin servers that do not send CORS headers.
 * Such media plays silently inside a Web Audio graph, so the element outputs directly instead.
 */
class DirectOutput implements ElementOutput {
    public readonly usesAudioContext = false
    private ramp: LinearRamp | null = null

    constructor(
        private readonly element: HTMLAudioElement,
        settings: EngineSettings
    ) {
        element.volume = settings.volume
        element.muted = settings.muted
    }

    public setVolume(volume: number) {
        this.cancelRamp()
        this.element.volume = volume
    }

    public rampVolume(from: number, to: number, durationMs: number) {
        this.cancelRamp()
        this.ramp = new LinearRamp(from, to, durationMs, {
            onUpdate: (volume) => {
                this.element.volume = clamp(volume, 0, 1)
            }
        })
    }

    public setMuted(muted: boolean) {
        this.element.muted = muted
    }

    public dispose() {
        this.cancelRamp()
    }

    private cancelRamp() {
        this.ramp?.cancel()
        this.ramp = null
    }
}

/**
 * Streams audio: an HTMLAudioElement downloads and decodes progressively, so playback starts
 * before the file has fully downloaded. Use for live streams (duration === Infinity) and long files.
 *
 * When the server allows it (same origin or CORS), the element is routed through the same Web Audio
 * output chain as decoded buffers; otherwise it falls back to playing directly.
 */
export class MediaElementEngine implements PlaybackEngine {
    public readonly kind = "stream"

    private element: HTMLAudioElement | null = null
    private output: ElementOutput | null = null
    private listeners = new AbortController()
    private playing = false
    private playRequestPending = false
    private playToken = 0
    private cancelPendingPlay: (() => void) | null = null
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

    /** Whether audio is routed through the Web Audio graph (false when the server lacks CORS headers) */
    public get isRoutedThroughWebAudio(): boolean {
        return this.output?.usesAudioContext ?? false
    }

    public async load(): Promise<void> {
        try {
            await this.loadElement(true)
        } catch (error) {
            if (this.disposed) throw error
            // Most likely a cross-origin server without CORS headers: retry without CORS, playing directly.
            // A genuinely broken source simply fails again.
            this.releaseElement()
            await this.loadElement(false)
        }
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
                            // retry from within the next user gesture, mirroring the AudioContext unlock
                            stopWaitingForGesture ??=
                                userGestures.subscribe(attempt)
                        } else {
                            settle(() => reject(error))
                        }
                    }
                )
            }

            // routed audio is silent until the shared context runs, so wait for it first
            const ready = this.output?.usesAudioContext
                ? audioContextManager.resume()
                : Promise.resolve()

            ready.then(() => {
                if (token !== this.playToken || this.disposed) {
                    settle(() => resolve(false))
                } else {
                    attempt()
                }
            })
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
        this.settings.volume = volume
        this.output?.setVolume(volume)
    }

    public rampVolume(from: number, to: number, durationMs: number): void {
        this.settings.volume = to
        this.output?.rampVolume(from, to, durationMs)
    }

    public setMuted(muted: boolean): void {
        this.settings.muted = muted
        this.output?.setMuted(muted)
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
        this.playing = false
        this.releaseElement()
    }

    private loadElement(useCors: boolean): Promise<void> {
        const element = new Audio()
        this.element = element
        this.listeners = new AbortController()
        if (useCors) element.crossOrigin = "anonymous"
        element.preload = "auto"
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
                    try {
                        this.output = useCors
                            ? new GraphOutput(element, this.settings)
                            : new DirectOutput(element, this.settings)
                        resolve()
                    } catch (error) {
                        reject(error)
                    }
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

    private releaseElement() {
        this.listeners.abort()
        this.output?.dispose()
        this.output = null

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

    private cancelPlayRequest() {
        this.playToken++
        this.playRequestPending = false
        this.cancelPendingPlay?.()
        this.cancelPendingPlay = null
    }
}
