import { userEvent } from "vitest/browser"

/**
 * Generates a mono 16-bit PCM WAV containing a sine tone and returns a Blob URL for it.
 * Blob URLs work with both fetch (buffer engine) and <audio> (stream engine), so tests need no server fixtures.
 */
export function createToneUrl(seconds: number, frequency = 440): string {
    const sampleRate = 22050
    const samples = Math.round(seconds * sampleRate)
    const view = new DataView(new ArrayBuffer(44 + samples * 2))

    const writeString = (offset: number, value: string) => {
        for (let i = 0; i < value.length; i++) {
            view.setUint8(offset + i, value.charCodeAt(i))
        }
    }

    writeString(0, "RIFF")
    view.setUint32(4, 36 + samples * 2, true)
    writeString(8, "WAVE")
    writeString(12, "fmt ")
    view.setUint32(16, 16, true) // fmt chunk size
    view.setUint16(20, 1, true) // PCM
    view.setUint16(22, 1, true) // mono
    view.setUint32(24, sampleRate, true)
    view.setUint32(28, sampleRate * 2, true) // byte rate
    view.setUint16(32, 2, true) // block align
    view.setUint16(34, 16, true) // bits per sample
    writeString(36, "data")
    view.setUint32(40, samples * 2, true)

    for (let i = 0; i < samples; i++) {
        const sample = Math.sin((2 * Math.PI * frequency * i) / sampleRate)
        view.setInt16(44 + i * 2, sample * 0.2 * 0x7fff, true)
    }

    return URL.createObjectURL(new Blob([view], { type: "audio/wav" }))
}

/** Performs a real user click so the page is granted user activation (required to start audio) */
export async function grantUserActivation() {
    let target = document.getElementById("activation-target")
    if (!target) {
        target = document.createElement("button")
        target.id = "activation-target"
        target.textContent = "activate"
        document.body.appendChild(target)
    }
    await userEvent.click(target)
}

export const sleep = (ms: number) =>
    new Promise<void>((resolve) => setTimeout(resolve, ms))

export const ENGINES = [
    { name: "buffered audio", stream: false },
    { name: "streamed audio", stream: true }
] as const
