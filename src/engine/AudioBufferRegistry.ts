import { FetchBlockedError } from "./errors"

interface Entry {
    readonly buffer: Promise<AudioBuffer>
    readonly abort: AbortController
    references: number
}

/**
 * Reference-counted cache of decoded audio (Flyweight).
 *
 * Fetching + decoding happens once per src no matter how many sounds use it.
 * When the last reference is released the in-flight request is aborted (if still pending)
 * and the decoded buffer becomes eligible for garbage collection.
 * Failed requests are never cached, so a later attempt will retry.
 */
class AudioBufferRegistry {
    private readonly entries = new Map<string, Entry>()

    public acquire(
        src: string,
        context: BaseAudioContext
    ): Promise<AudioBuffer> {
        const existing = this.entries.get(src)
        if (existing) {
            existing.references += 1
            return existing.buffer
        }

        const abort = new AbortController()
        const buffer = AudioBufferRegistry.fetchAndDecode(
            src,
            context,
            abort.signal
        )
        const entry: Entry = { buffer, abort, references: 1 }
        this.entries.set(src, entry)

        buffer.catch(() => {
            if (this.entries.get(src) === entry) this.entries.delete(src)
        })

        return buffer
    }

    public release(src: string): void {
        const entry = this.entries.get(src)
        if (!entry) return

        entry.references -= 1
        if (entry.references <= 0) {
            entry.abort.abort()
            this.entries.delete(src)
        }
    }

    private static async fetchAndDecode(
        src: string,
        context: BaseAudioContext,
        signal: AbortSignal
    ): Promise<AudioBuffer> {
        const response = await fetch(src, { signal }).catch(
            (error: unknown) => {
                throw signal.aborted ? error : new FetchBlockedError(src, error)
            }
        )
        if (!response.ok) {
            throw new Error(
                `Request for ${src} failed with status ${response.status}`
            )
        }

        const data = await response.arrayBuffer()
        return context.decodeAudioData(data)
    }
}

export const audioBufferRegistry = new AudioBufferRegistry()
