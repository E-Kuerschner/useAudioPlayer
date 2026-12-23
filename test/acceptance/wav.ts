export interface Segment {
    /** Tone frequency in Hz */
    frequency: number
    seconds: number
}

const SAMPLE_RATE = 22050

/** Peak level of the generated tones, where 1 is the loudest possible sample */
export const TONE_AMPLITUDE = 0.4

/** Creates a mono 16-bit PCM WAV file that plays the segments one after another */
export function createWav(segments: Segment[]): Buffer {
    const samples = segments.flatMap(({ frequency, seconds }) =>
        Array.from({ length: Math.round(seconds * SAMPLE_RATE) }, (_, i) =>
            Math.sin((2 * Math.PI * frequency * i) / SAMPLE_RATE)
        )
    )

    const file = Buffer.alloc(44 + samples.length * 2)
    file.write("RIFF", 0)
    file.writeUInt32LE(36 + samples.length * 2, 4)
    file.write("WAVEfmt ", 8)
    file.writeUInt32LE(16, 16) // fmt chunk size
    file.writeUInt16LE(1, 20) // PCM
    file.writeUInt16LE(1, 22) // mono
    file.writeUInt32LE(SAMPLE_RATE, 24)
    file.writeUInt32LE(SAMPLE_RATE * 2, 28) // byte rate
    file.writeUInt16LE(2, 32) // block align
    file.writeUInt16LE(16, 34) // bits per sample
    file.write("data", 36)
    file.writeUInt32LE(samples.length * 2, 40)
    samples.forEach((sample, i) =>
        file.writeInt16LE(
            Math.round(sample * TONE_AMPLITUDE * 0x7fff),
            44 + i * 2
        )
    )
    return file
}
