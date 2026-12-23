import { isBrowser } from "./environment"

/**
 * Events which grant "user activation" in browsers.
 * Audio playback (AudioContext#resume, HTMLMediaElement#play) is only allowed after one of these.
 * Several are listened to because different browsers/input types activate on different events
 * (e.g. touch input activates on pointerup/touchend rather than pointerdown).
 */
const ACTIVATION_EVENTS = [
    "pointerdown",
    "pointerup",
    "mousedown",
    "keydown",
    "touchend",
    "click"
] as const

type GestureCallback = () => void

/**
 * Observer that notifies subscribers synchronously from within user-gesture event handlers,
 * which is the only place browsers permit audio to be unlocked.
 *
 * Document listeners are only attached while there is at least one subscriber.
 */
class UserGestureObserver {
    private readonly subscribers = new Set<GestureCallback>()
    private listening = false

    /** Subscribes to every subsequent user gesture until the returned function is called */
    public subscribe(callback: GestureCallback): () => void {
        this.subscribers.add(callback)
        this.attach()

        return () => {
            this.subscribers.delete(callback)
            if (this.subscribers.size === 0) this.detach()
        }
    }

    private readonly handleGesture = () => {
        for (const callback of [...this.subscribers]) {
            callback()
        }
    }

    private attach() {
        if (this.listening || !isBrowser()) return
        this.listening = true
        for (const event of ACTIVATION_EVENTS) {
            document.addEventListener(event, this.handleGesture, {
                capture: true,
                passive: true
            })
        }
    }

    private detach() {
        if (!this.listening) return
        this.listening = false
        for (const event of ACTIVATION_EVENTS) {
            document.removeEventListener(event, this.handleGesture, {
                capture: true
            })
        }
    }
}

export const userGestures = new UserGestureObserver()
