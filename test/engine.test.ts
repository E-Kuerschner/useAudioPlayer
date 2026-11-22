import { describe, expect, it, vi } from "vitest"

import { canPlayFormat, resolveFormat } from "../src/engine/codecs"
import { EventEmitter } from "../src/engine/EventEmitter"
import { MediaElementEngine } from "../src/engine/MediaElementEngine"
import { PlayheadClock } from "../src/engine/PlayheadClock"
import { createToneUrl } from "./fixtures"

describe("PlayheadClock", () => {
    const setup = () => {
        let time = 0
        const clock = new PlayheadClock(() => time)
        clock.duration = 10
        return { clock, advance: (seconds: number) => (time += seconds) }
    }

    it("advances only while running", () => {
        const { clock, advance } = setup()
        advance(1)
        expect(clock.position).toBe(0)

        clock.start()
        advance(2)
        expect(clock.position).toBe(2)

        clock.pause()
        advance(5)
        expect(clock.position).toBe(2)
    })

    it("re-anchors on rate changes so earlier time is not re-scaled", () => {
        const { clock, advance } = setup()
        clock.start()
        advance(2)
        clock.setRate(2)
        advance(1)
        expect(clock.position).toBe(4)
        expect(clock.secondsUntilEnd).toBe(3)
    })

    it("wraps when looping and clamps when not", () => {
        const { clock, advance } = setup()
        clock.seek(8)
        clock.start()
        advance(4)
        expect(clock.position).toBe(10)

        clock.setLoop(true)
        clock.seek(8)
        advance(4)
        expect(clock.position).toBe(2)
    })
})

describe("EventEmitter", () => {
    class Emitter extends EventEmitter<{ ping: [value: number] }> {
        public ping(value: number) {
            this.emit("ping", value)
        }
    }

    it("supports on, once and off", () => {
        const emitter = new Emitter()
        const always = vi.fn()
        const once = vi.fn()
        const removed = vi.fn()

        emitter.on("ping", always)
        emitter.once("ping", once)
        const unsubscribe = emitter.on("ping", removed)
        unsubscribe()

        emitter.ping(1)
        emitter.ping(2)
        expect(always).toHaveBeenCalledTimes(2)
        expect(always).toHaveBeenLastCalledWith(2)
        expect(once).toHaveBeenCalledOnce()
        expect(removed).not.toHaveBeenCalled()

        emitter.off("ping", always)
        emitter.ping(3)
        expect(always).toHaveBeenCalledTimes(2)
        expect(emitter.listenerCount("ping")).toBe(0)
    })

    it("keeps notifying listeners when one throws", async () => {
        const emitter = new Emitter()
        const after = vi.fn()
        const errors: unknown[] = []
        const onError = (event: ErrorEvent) => {
            event.preventDefault()
            errors.push(event.error)
        }
        window.addEventListener("error", onError)

        emitter.on("ping", () => {
            throw new Error("boom")
        })
        emitter.on("ping", after)
        emitter.ping(1)

        expect(after).toHaveBeenCalledOnce()
        await new Promise((resolve) => setTimeout(resolve, 0))
        window.removeEventListener("error", onError)
        expect(errors).toHaveLength(1)
    })
})

describe("codecs", () => {
    it("resolves formats from hints, extensions and data URIs", () => {
        expect(resolveFormat("/a/song.MP3?x=1#t")).toBe("mp3")
        expect(resolveFormat("https://radio.example.com")).toBeNull()
        expect(resolveFormat("https://radio.example.com/live", ".MP3")).toBe(
            "mp3"
        )
        expect(resolveFormat("data:audio/wav;base64,AAAA")).toBe("wav")
        expect(resolveFormat("blob:http://localhost/1234")).toBeNull()
    })

    it("only rejects formats the browser definitely cannot play", () => {
        expect(canPlayFormat("wav")).toBe(true)
        expect(canPlayFormat(null)).toBe(true)
        expect(canPlayFormat("totally-unknown")).toBe(true)
    })
})

describe("MediaElementEngine", () => {
    it("routes same-origin streams through the Web Audio graph", async () => {
        const noop = () => {}
        const engine = new MediaElementEngine(
            createToneUrl(1),
            { volume: 1, muted: false, rate: 1, loop: false },
            {
                onEnded: noop,
                onLoopBoundary: noop,
                onExternalPause: noop,
                onExternalPlay: noop,
                onMediaError: noop
            }
        )
        await engine.load()
        expect(engine.isRoutedThroughWebAudio).toBe(true)
        engine.dispose()
    })
})
