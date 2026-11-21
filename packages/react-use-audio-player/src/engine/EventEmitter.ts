/**
 * Maps an event name to the tuple of arguments its listeners receive.
 * e.g. `{ seek: [position: number]; load: [] }`
 */
export type EventMap<T> = { [K in keyof T]: unknown[] }

export type Listener<Args extends unknown[]> = (...args: Args) => void

/** Listeners are stored type-erased; the public methods guarantee they match their event */
type AnyListener = (...args: unknown[]) => void

interface Registration {
    readonly listener: AnyListener
    readonly once: boolean
}

/**
 * A small, strongly typed implementation of the Observer pattern.
 *
 * - `on` returns an unsubscribe function so callers can easily tear down exactly the listeners they added.
 * - A listener that throws does not prevent the remaining listeners from being notified;
 *   the error is re-thrown asynchronously so it still surfaces in the console.
 */
export class EventEmitter<Events extends EventMap<Events>> {
    private readonly registry = new Map<keyof Events, Registration[]>()

    /** Registers a listener for an event. Returns a function which removes the listener. */
    public on<E extends keyof Events>(
        event: E,
        listener: Listener<Events[E]>
    ): () => void {
        return this.add(event, listener, false)
    }

    /** Registers a listener which is removed after it is invoked once. Returns a function which removes the listener. */
    public once<E extends keyof Events>(
        event: E,
        listener: Listener<Events[E]>
    ): () => void {
        return this.add(event, listener, true)
    }

    /**
     * Removes listeners.
     *  - `off(event, listener)` removes a single listener
     *  - `off(event)` removes every listener for the event
     *  - `off()` removes every listener for every event
     */
    public off<E extends keyof Events>(
        event?: E,
        listener?: Listener<Events[E]>
    ): void {
        if (event === undefined) {
            this.registry.clear()
            return
        }

        if (listener === undefined) {
            this.registry.delete(event)
            return
        }

        const remaining = (this.registry.get(event) ?? []).filter(
            (registration) =>
                registration.listener !== (listener as unknown as AnyListener)
        )
        this.setRegistrations(event, remaining)
    }

    /** Returns the number of listeners currently registered for an event */
    public listenerCount(event: keyof Events): number {
        return this.registry.get(event)?.length ?? 0
    }

    protected emit<E extends keyof Events>(
        event: E,
        ...args: Events[E]
    ): void {
        const registrations = this.registry.get(event)
        if (!registrations || registrations.length === 0) return

        // drop one-time listeners before invoking so re-entrant emits don't call them twice
        if (registrations.some((registration) => registration.once)) {
            this.setRegistrations(
                event,
                registrations.filter((registration) => !registration.once)
            )
        }

        // iterate over a copy; listeners may add/remove listeners while being notified
        for (const { listener } of [...registrations]) {
            try {
                listener(...args)
            } catch (error) {
                queueMicrotask(() => {
                    throw error
                })
            }
        }
    }

    private add<E extends keyof Events>(
        event: E,
        listener: Listener<Events[E]>,
        once: boolean
    ): () => void {
        const registration: Registration = {
            listener: listener as unknown as AnyListener,
            once
        }
        this.registry.set(event, [
            ...(this.registry.get(event) ?? []),
            registration
        ])

        return () => {
            const remaining = (this.registry.get(event) ?? []).filter(
                (r) => r !== registration
            )
            this.setRegistrations(event, remaining)
        }
    }

    private setRegistrations(
        event: keyof Events,
        registrations: Registration[]
    ) {
        if (registrations.length === 0) {
            this.registry.delete(event)
        } else {
            this.registry.set(event, registrations)
        }
    }
}
