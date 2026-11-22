import { useAudioPlayer } from "../../src"

/** Rendered on the server in Node (ssr.test.tsx) and hydrated in the browser (hydration.test.tsx) */
export function HydrationApp({ src }: { src: string }) {
    const { isReady, isPlaying, togglePlayPause } = useAudioPlayer(src)
    return (
        <button disabled={!isReady} onClick={togglePlayPause}>
            {isPlaying ? "Pause" : "Play"}
        </button>
    )
}

/** The server markup for HydrationApp, asserted in Node and hydrated in the browser */
export const SERVER_HTML = '<button disabled="">Play</button>'
