import type { AudioSound, AudioSoundEvents } from "./engine/AudioSound"
import { soundCache } from "./soundCache"
import type { AudioControls, AudioLoadOptions } from "./types"

type Subscriber = () => void

/**
 * The state (snapshot) managed by the store
 * Mutations to the state will be broadcast to all subscribers.
 */
export type Snapshot = {
    /** Indicates whether the audio is in an unloaded state. */
    readonly isUnloaded: boolean
    /** Indicates whether the audio is currently loading. */
    readonly isLoading: boolean
    /** Indicates whether the audio is loaded and ready to play. */
    readonly isReady: boolean
    /** Represents the total duration of the audio in seconds. 0 until a sound is loaded */
    readonly duration: number
    /** The playback rate of the audio. A value of 1 indicates normal playback speed. */
    readonly rate: number
    /** The volume level of the audio, typically between 0 (muted) and 1 (full volume). */
    readonly volume: number
    /** An error message, if an issue occurred with the audio. */
    readonly error?: string
    /** Indicates whether the audio is set to loop after reaching its end. */
    readonly isLooping: boolean
    /** Indicates whether the audio is currently paused. */
    readonly isPaused: boolean
    /** Indicates whether the audio is currently stopped. */
    readonly isStopped: boolean
    /** Indicates whether the audio is currently playing. */
    readonly isPlaying: boolean
    /** Indicates whether the audio is currently muted. */
    readonly isMuted: boolean
}

export const defaultState: Snapshot = {
    isUnloaded: true,
    isLoading: false,
    isReady: false,
    isLooping: false,
    isPlaying: false,
    isStopped: false,
    isPaused: false,
    duration: 0,
    rate: 1,
    volume: 1,
    isMuted: false,
    error: undefined
}

/** Every sound event that can change the snapshot */
const SYNC_EVENTS = [
    "load",
    "play",
    "end",
    "pause",
    "stop",
    "mute",
    "volume",
    "rate",
    "seek",
    "loop",
    "fade"
] as const satisfies ReadonlyArray<keyof AudioSoundEvents>

const LOAD_ERROR = "Failed to load audio source"
const PLAY_ERROR = "Failed to play audio source"

const snapshotOf = (sound: AudioSound): Snapshot => {
    if (sound.state === "unloaded") return defaultState

    const isPlaying = sound.isPlaying
    const position = sound.position
    return {
        isUnloaded: false,
        isLoading: sound.state === "loading",
        isReady: sound.state === "loaded",
        isLooping: sound.loop,
        isPlaying,
        isStopped: !isPlaying && position === 0,
        isPaused: !isPlaying && position > 0,
        duration: sound.duration,
        rate: sound.rate,
        volume: sound.volume,
        isMuted: sound.muted
    }
}

const shallowEqual = (a: Snapshot, b: Snapshot): boolean => {
    const keys = Object.keys(a) as Array<keyof Snapshot>
    return (
        keys.length === Object.keys(b).length &&
        keys.every((key) => Object.is(a[key], b[key]))
    )
}

/**
 * Bridges an AudioSound to React's useSyncExternalStore.
 *
 * Subscribes to the sound's events and keeps an immutable Snapshot of its state,
 * notifying React subscribers only when the snapshot actually changes.
 * All public methods are bound arrow functions so they can be handed to React directly.
 */
export class AudioStore implements AudioControls {
    private currentSound: AudioSound | null = null
    private detachListeners: Array<() => void> = []
    private readonly subscribers = new Set<Subscriber>()
    private snapshot: Snapshot = defaultState

    /** The sound currently managed by the store */
    public get sound(): AudioSound | null {
        return this.currentSound
    }

    public get src(): string | null {
        return this.currentSound?.src ?? null
    }

    // ----- useSyncExternalStore contract -----

    public readonly subscribe = (subscriber: Subscriber) => {
        this.subscribers.add(subscriber)
        return () => {
            this.subscribers.delete(subscriber)
        }
    }

    public readonly getSnapshot = (): Snapshot => this.snapshot

    // ----- lifecycle -----

    /** Loads a new audio resource, replacing (and cleaning up) any current one */
    public readonly load = (src: string, options: AudioLoadOptions = {}) => {
        this.teardown()

        const sound = soundCache.acquire({
            src,
            format: options.format,
            stream: options.stream ?? options.html5,
            autoplay: options.autoplay,
            loop: options.loop,
            volume: options.initialVolume,
            muted: options.initialMute,
            rate: options.initialRate
        })
        this.currentSound = sound
        this.attach(sound, options)

        this.setSnapshot({ ...snapshotOf(sound), error: undefined })
    }

    /** Removes listeners, unloads the sound and resets state */
    public readonly destroy = () => {
        this.teardown()
        this.setSnapshot(defaultState)
    }

    // ----- AudioControls -----

    public readonly play = () => this.currentSound?.play()

    public readonly pause = () => this.currentSound?.pause()

    public readonly togglePlayPause = () =>
        this.snapshot.isPlaying ? this.pause() : this.play()

    public readonly stop = () => this.currentSound?.stop()

    public readonly setVolume = (volume: number) =>
        this.currentSound?.setVolume(volume)

    public readonly setRate = (rate: number) => this.currentSound?.setRate(rate)

    public readonly loopOn = () => this.currentSound?.setLoop(true)

    public readonly loopOff = () => this.currentSound?.setLoop(false)

    public readonly toggleLoop = () =>
        this.snapshot.isLooping ? this.loopOff() : this.loopOn()

    public readonly mute = () => this.currentSound?.setMuted(true)

    public readonly unmute = () => this.currentSound?.setMuted(false)

    public readonly toggleMute = () =>
        this.snapshot.isMuted ? this.unmute() : this.mute()

    public readonly seek = (seconds: number) => {
        // live streams have an Infinity duration and cannot be seeked
        if (this.snapshot.duration !== Infinity) this.currentSound?.seek(seconds)
    }

    public readonly getPosition = (): number => this.currentSound?.position ?? 0

    public readonly fade = (
        startVolume: number,
        endVolume: number,
        durationMs: number
    ) => this.currentSound?.fade(startVolume, endVolume, durationMs)

    // ----- internals -----

    private attach(sound: AudioSound, options: AudioLoadOptions) {
        const callbacks = [
            ["load", options.onload],
            ["play", options.onplay],
            ["end", options.onend],
            ["pause", options.onpause],
            ["stop", options.onstop]
        ] as const

        // consumer callbacks run before the snapshot syncs, matching v4 behavior
        for (const [event, callback] of callbacks) {
            if (callback) {
                this.detachListeners.push(sound.on(event, () => callback()))
            }
        }

        const sync = () => this.setSnapshot(snapshotOf(sound))
        for (const event of SYNC_EVENTS) {
            this.detachListeners.push(sound.on(event, sync))
        }

        this.detachListeners.push(
            sound.on("loaderror", (error) => {
                console.error("Audio load error:", error)
                this.setSnapshot({ ...snapshotOf(sound), error: LOAD_ERROR })
            }),
            sound.on("playerror", (error) => {
                console.error("Audio playback error:", error)
                this.setSnapshot({ ...snapshotOf(sound), error: PLAY_ERROR })
            })
        )
    }

    private teardown() {
        // remove only this store's listeners; the sound may be shared through the cache
        for (const detach of this.detachListeners) detach()
        this.detachListeners = []

        if (this.currentSound) {
            soundCache.release(this.currentSound)
            this.currentSound = null
        }
    }

    private setSnapshot(update: Partial<Snapshot>) {
        const next: Snapshot = { ...this.snapshot, ...update }
        if (shallowEqual(next, this.snapshot)) return

        this.snapshot = next
        for (const subscriber of this.subscribers) subscriber()
    }
}
