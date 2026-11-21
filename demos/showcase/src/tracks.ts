/** Resolves a file in /public against the deploy base path (e.g. "/useAudioPlayer/" on GitHub Pages) */
export const asset = (file: string) => `${import.meta.env.BASE_URL}${file}`

export const tracks = [
    asset("baby_seal.m4a"),
    asset("jam_2.m4a"),
    asset("jam_4.m4a"),
    asset("jam_8.m4a"),
    asset("jam_10.m4a")
]

/** A live internet radio stream; must be played with `html5: true` */
export const STREAM_URL = "https://stream.toohotradio.net/128"
