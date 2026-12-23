import { userGestures } from "./UserGestureObserver"

/**
 * Owns the single AudioContext shared by every Web Audio backed sound (Singleton).
 *
 * - The context is created lazily, on first use, never at import time (SSR safe, test-stub friendly).
 * - Browsers create contexts in a "suspended" state until a user gesture occurs.
 *   The manager automatically resumes the context on the first gesture so that later playback is
 *   instant, and `resume()` lets callers wait for a running context before starting playback.
 */
class AudioContextManager {
    private context: AudioContext | null = null
    private running: Promise<void> | null = null

    /** Returns the shared context, creating it on first access */
    public getContext(): AudioContext {
        if (this.context === null || this.context.state === "closed") {
            this.context = new window.AudioContext()
            // unlock eagerly on the first gesture, even before anything is played
            void this.resume()
        }

        return this.context
    }

    /**
     * Resolves once the shared context is running.
     * If the browser blocks resuming (no user gesture yet), the promise stays pending
     * and resolves after the next user gesture successfully resumes the context.
     */
    public resume(): Promise<void> {
        const context = this.getContext()
        if (context.state === "running") return Promise.resolve()

        if (this.running === null) {
            this.running = new Promise<void>((resolve) => {
                const tryResume = () => {
                    context.resume().catch(() => {
                        // blocked by autoplay policy; a later gesture will retry
                    })
                }

                const onStateChange = () => {
                    if (context.state !== "running") return
                    unsubscribe()
                    context.removeEventListener("statechange", onStateChange)
                    this.running = null
                    resolve()
                }

                const unsubscribe = userGestures.subscribe(tryResume)
                context.addEventListener("statechange", onStateChange)
                tryResume()
            })
        }

        return this.running
    }
}

export const audioContextManager = new AudioContextManager()
