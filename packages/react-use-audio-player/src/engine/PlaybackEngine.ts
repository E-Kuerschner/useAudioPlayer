/**
 * How audio is fed into the Web Audio graph:
 *  - `buffer`: downloaded and decoded up front, then played from memory (sample accurate, gapless loops)
 *  - `stream`: decoded progressively by a media element while it downloads (live streams, long files)
 */
export type PlaybackEngineKind = "buffer" | "stream"

/** Settings which an engine must honor whether or not its media has loaded yet */
export interface EngineSettings {
    volume: number
    muted: boolean
    rate: number
    loop: boolean
}

/**
 * Notifications an engine sends back to its owner (Delegate pattern).
 * These cover state changes that happen *without* a corresponding method call.
 */
export interface PlaybackEngineDelegate {
    /** Playback naturally reached the end of the media and stopped (position is reset to 0) */
    onEnded(): void
    /** Playback reached the end of the media and wrapped back to the start because looping is on */
    onLoopBoundary(): void
    /** Playback was paused by something other than the engine (e.g. OS media controls) */
    onExternalPause(): void
    /** Playback was started by something other than the engine (e.g. OS media controls) */
    onExternalPlay(): void
    /** The media failed after it had loaded (e.g. a network failure while streaming) */
    onMediaError(error: unknown): void
}

/**
 * Strategy interface implemented by each audio backend.
 *
 * Engines are deliberately "dumb": they perform media operations and report what happened.
 * Policy (load state, deferring play until loaded, fades, events) lives in AudioSound.
 */
export interface PlaybackEngine {
    readonly kind: PlaybackEngineKind
    /** Duration in seconds; 0 until loaded, Infinity for live streams */
    readonly duration: number
    /** Whether audio is currently playing */
    readonly isPlaying: boolean
    /** Playhead position in seconds */
    readonly position: number

    /** Fetches/prepares the media. Rejects if the media cannot be loaded */
    load(): Promise<void>
    /**
     * Begins playback from the current position. Only called once loaded.
     * Resolves `true` once audio has started, `false` if cancelled by pause/stop/dispose before it started.
     * May stay pending until a user gesture when the browser blocks autoplay.
     */
    play(): Promise<boolean>
    pause(): void
    /** Stops playback and resets the position to 0 */
    stop(): void
    seek(position: number): void

    /** Sets the volume immediately, cancelling any volume ramp */
    setVolume(volume: number): void
    /** Linearly ramps the volume between two values */
    rampVolume(from: number, to: number, durationMs: number): void
    setMuted(muted: boolean): void
    setRate(rate: number): void
    setLoop(loop: boolean): void

    /** Releases every resource held by the engine. The engine is unusable afterwards */
    dispose(): void
}
