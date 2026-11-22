import { AudioSound, type AudioSoundOptions } from "./engine/AudioSound"
import { isBrowser } from "./engine/environment"

/**
 * Tracks every AudioSound created by the library, keyed by src.
 *
 * This prevents duplicate sounds being created in certain edge cases,
 * React StrictMode (which renders components twice) being one such scenario.
 */
class SoundCache {
    private readonly sounds = new Map<string, AudioSound>()

    public acquire(options: AudioSoundOptions): AudioSound {
        const cached = this.sounds.get(options.src)
        if (cached) return cached

        const sound = new AudioSound(options)
        // sounds created during SSR are inert; caching them would leak across requests
        if (isBrowser()) this.sounds.set(options.src, sound)
        return sound
    }

    public release(sound: AudioSound): void {
        sound.unload()
        if (this.sounds.get(sound.src) === sound) {
            this.sounds.delete(sound.src)
        }
    }

    public clear(): void {
        for (const sound of this.sounds.values()) sound.unload()
        this.sounds.clear()
    }
}

export const soundCache = new SoundCache()
