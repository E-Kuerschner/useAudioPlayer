/** Resolves a file in /public against the deploy base path (e.g. "/useAudioPlayer/" on GitHub Pages) */
export const asset = (file: string) => `${import.meta.env.BASE_URL}${file}`

export type Track = { id: string; title: string; url: string }

export const tracks: Track[] = [
    { id: "baby_seal", title: "Baby Seal", url: asset("baby_seal.m4a") },
    { id: "jam_2", title: "Jam No. 2", url: asset("jam_2.m4a") },
    { id: "jam_4", title: "Jam No. 4", url: asset("jam_4.m4a") },
    { id: "jam_8", title: "Jam No. 8", url: asset("jam_8.m4a") },
    { id: "jam_10", title: "Jam No. 10", url: asset("jam_10.m4a") }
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
