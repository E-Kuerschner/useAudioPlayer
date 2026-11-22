/** MIME types to probe for each known extension; any non-empty canPlayType answer counts as support */
const MIME_TYPES: Record<string, readonly string[]> = {
    mp3: ["audio/mpeg", "audio/mp3"],
    mpeg: ["audio/mpeg"],
    opus: ['audio/ogg; codecs="opus"', "audio/opus"],
    ogg: ['audio/ogg; codecs="vorbis"', "audio/ogg"],
    oga: ['audio/ogg; codecs="vorbis"', "audio/ogg"],
    wav: ['audio/wav; codecs="1"', "audio/wav", "audio/x-wav"],
    aac: ["audio/aac"],
    caf: ["audio/x-caf"],
    m4a: ["audio/x-m4a", "audio/m4a", "audio/mp4", "audio/aac"],
    m4b: ["audio/x-m4b", "audio/m4b", "audio/mp4", "audio/aac"],
    mp4: ["audio/x-mp4", "audio/mp4", "audio/aac"],
    weba: ['audio/webm; codecs="vorbis"', "audio/webm"],
    webm: ['audio/webm; codecs="vorbis"', "audio/webm"],
    dolby: ['audio/mp4; codecs="ec-3"'],
    flac: ["audio/x-flac", "audio/flac"]
}

const supportCache = new Map<string, boolean>()

/**
 * Determines the format of an audio resource from an explicit format hint,
 * a data URI's MIME type or the file extension of the URL's path.
 */
export function resolveFormat(src: string, format?: string): string | null {
    if (format) return format.toLowerCase().replace(/^\./, "")

    const dataUri = /^data:audio\/([^;,]+)[;,]/i.exec(src)
    if (dataUri) return dataUri[1].toLowerCase()

    let path = src
    try {
        path = new URL(src, "http://localhost").pathname
    } catch {
        path = src.split(/[?#]/, 1)[0]
    }

    const extension = /\.([a-z0-9]+)$/i.exec(path)
    return extension ? extension[1].toLowerCase() : null
}

/**
 * Returns false only when the format is known AND the browser definitely cannot play it.
 * Unknown formats (e.g. extension-less stream URLs) are allowed through, letting the browser sniff the content.
 */
export function canPlayFormat(format: string | null): boolean {
    if (format === null) return true

    const candidates = MIME_TYPES[format]
    if (!candidates) return true

    const cached = supportCache.get(format)
    if (cached !== undefined) return cached

    const probe = document.createElement("audio")
    const supported = candidates.some(
        (mime) => probe.canPlayType(mime) !== ""
    )
    supportCache.set(format, supported)
    return supported
}
