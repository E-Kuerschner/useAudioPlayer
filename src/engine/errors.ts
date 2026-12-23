export type AudioErrorKind = "load" | "play"

/**
 * Error emitted with the `loaderror` and `playerror` events of an AudioSound.
 * The original error (network, decoding, MediaError, DOMException...) is available via `cause`.
 */
export class AudioError extends Error {
    public readonly kind: AudioErrorKind

    constructor(kind: AudioErrorKind, message: string, cause?: unknown) {
        super(message, cause === undefined ? undefined : { cause })
        this.name = "AudioError"
        this.kind = kind
    }
}

/** The browser could not complete a request at all: the server is unreachable or does not allow it (CORS) */
export class FetchBlockedError extends Error {
    constructor(src: string, cause: unknown) {
        super(`Request for ${src} was blocked or failed`, { cause })
        this.name = "FetchBlockedError"
    }
}

/** Browsers reject media playback with a NotAllowedError when it was not started by a user gesture */
export const isAutoplayBlocked = (error: unknown): boolean =>
    error instanceof DOMException && error.name === "NotAllowedError"
