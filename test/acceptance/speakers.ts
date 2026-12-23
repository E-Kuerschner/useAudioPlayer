import { TONE_AMPLITUDE } from "./wav"

/**
 * Listens to what the page actually sends to the speakers, independently of the library under test.
 *
 * A player can report `isPlaying: true` while being silent, so the acceptance tests check the sound itself.
 * Everything that reaches an AudioContext's destination is tapped, as is every <audio> element that plays
 * directly (which is how v4 plays `html5` audio). Must be imported before the library.
 */

const FFT_SIZE = 2048

const connect = AudioNode.prototype.connect as (
    this: AudioNode,
    ...args: unknown[]
) => AudioNode
const createMediaElementSource = AudioContext.prototype.createMediaElementSource
const play = HTMLMediaElement.prototype.play

const taps = new Map<BaseAudioContext, AnalyserNode>()
/** Elements whose sound flows through an AudioContext and is therefore already tapped */
const routedElements = new WeakSet<HTMLMediaElement>()
let elementContext: AudioContext | null = null

function tapFor(context: BaseAudioContext): AnalyserNode {
    let tap = taps.get(context)
    if (!tap) {
        tap = context.createAnalyser()
        tap.fftSize = FFT_SIZE
        taps.set(context, tap)
    }
    return tap
}

AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
    if (args[0] instanceof AudioDestinationNode) {
        connect.call(this, tapFor(this.context))
    }
    return connect.apply(this, args)
} as typeof AudioNode.prototype.connect

AudioContext.prototype.createMediaElementSource = function (element) {
    routedElements.add(element)
    return createMediaElementSource.call(this, element)
}

HTMLMediaElement.prototype.play = function () {
    // browsers mute cross-origin audio without CORS headers once it is tapped, so leave it alone
    const tappable =
        this.crossOrigin !== null ||
        new URL(this.currentSrc || this.src, location.href).origin ===
            location.origin

    if (tappable && !routedElements.has(this)) {
        elementContext ??= new AudioContext()
        void elementContext.resume()
        // the element's own volume and mute settings are applied before its sound gets here
        elementContext
            .createMediaElementSource(this)
            .connect(elementContext.destination)
    }
    return play.call(this)
}

/** Amplitude of a single frequency within the samples (Goertzel algorithm with a Hann window) */
function amplitudeOf(
    samples: Float32Array,
    frequency: number,
    sampleRate: number
): number {
    const coefficient = 2 * Math.cos((2 * Math.PI * frequency) / sampleRate)
    let previous = 0
    let beforePrevious = 0
    for (let i = 0; i < samples.length; i++) {
        const hann = 1 - Math.cos((2 * Math.PI * i) / (samples.length - 1))
        const current =
            samples[i] * hann + coefficient * previous - beforePrevious
        beforePrevious = previous
        previous = current
    }
    const power =
        previous ** 2 +
        beforePrevious ** 2 -
        coefficient * previous * beforePrevious
    return (2 * Math.sqrt(Math.max(0, power))) / samples.length
}

/** Every frequency used by the suite. They are far enough apart to be told apart reliably */
const TONES = [400, 550, 800, 1100, 1600, 3200] as const
export type Tone = (typeof TONES)[number]

/** How loudly a tone is playing right now, where 1 is one sound at full volume */
export function loudness(tone: Tone): number {
    let total = 0
    for (const [context, tap] of taps) {
        if (context.state !== "running") continue
        const samples = new Float32Array(FFT_SIZE)
        tap.getFloatTimeDomainData(samples)
        total += amplitudeOf(samples, tone, context.sampleRate)
    }
    return total / TONE_AMPLITUDE
}

/** The tones that can be heard right now, lowest first. Empty means silence */
export const audibleTones = (): Tone[] =>
    TONES.filter((tone) => loudness(tone) > 0.1)
