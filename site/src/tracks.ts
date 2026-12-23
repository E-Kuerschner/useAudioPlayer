/** Resolves a file in /public against the deploy base path (e.g. "/useAudioPlayer/" on GitHub Pages) */
export const asset = (file: string) => `${import.meta.env.BASE_URL}${file}`

export type Track = { id: string; title: string; url: string }

export const tracks: Track[] = [
    { id: "track-1", title: "Track 1", url: asset("track-1.m4a") },
    { id: "track-2", title: "Track 2", url: asset("track-2.m4a") },
    { id: "track-3", title: "Track 3", url: asset("track-3.m4a") },
    { id: "track-4", title: "Track 4", url: asset("track-4.m4a") },
    { id: "track-5", title: "Track 5", url: asset("track-5.m4a") }
]

/** A track whose file does not exist, used to demonstrate error handling */
export const missingTrack: Track = {
    id: "missing",
    title: "Missing file",
    url: asset("does_not_exist.m4a")
}

export const trackTitle = (url: string | null) =>
    [...tracks, missingTrack].find((track) => track.url === url)?.title ?? url ?? ""

/** A live internet radio station; must be loaded with `stream: true` */
export const STREAM_URL = "https://stream.toohotradio.net/128"
