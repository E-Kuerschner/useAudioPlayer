import { useEffect, useMemo, useRef, useSyncExternalStore } from "react"

import { type Snapshot, AudioStore, defaultState } from "./AudioStore"
import type { AudioSound } from "./engine/AudioSound"
import type { AudioControls, AudioLoadOptions } from "./types"

export type AudioPlayer = AudioControls &
    Snapshot & {
        /** A reference to the underlying AudioSound.
         * Use as an escape hatch for behavior not provided by useAudioPlayer, e.g. subscribing to events with `player.on("seek", ...)`.
         * Every change made through the AudioSound is broadcast as an event, so the hook's state stays in sync.
         * */
        player: AudioSound | null
        src: string | null
        /** A way to explicitly load an audio resource */
        load: (...args: [string, AudioLoadOptions | undefined]) => void
        /** Removes event listeners, resets state and unloads the internal AudioSound */
        cleanup: () => void
    }

const getServerSnapshot = () => defaultState

export function useAudioPlayer(
    src: string,
    options?: AudioLoadOptions
): Omit<AudioPlayer, "load">
export function useAudioPlayer(): AudioPlayer

/**
 * @param {string} src - The src path of the audio resource. Changing this will cause a new sound to immediately load
 * @param {AudioLoadOptions} options - Options for the loaded audio including initial properties and configuration. These can later be changed through the API.
 * @return {AudioPlayer} The audio player instance with methods for controlling playback and state.
 */
export function useAudioPlayer(src?: string, options?: AudioLoadOptions) {
    const storeRef = useRef<AudioStore | null>(null)
    if (storeRef.current === null) {
        storeRef.current = new AudioStore()
    }
    const store = storeRef.current

    // when the src param is used, load a new sound whenever the value changes
    if (src && src !== store.src) {
        store.load(src, options)
    }

    const state = useSyncExternalStore(
        store.subscribe,
        store.getSnapshot,
        getServerSnapshot
    )

    useEffect(() => {
        // load the sound on mount if the src param is being used
        // this is required for StrictMode when React may remount the hook
        if (src && store.src === null) {
            store.load(src, options)
        }

        // cleans up the sound when hook unmounts
        return () => store.destroy()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // the store's methods are bound, so the controls keep a stable identity across renders
    const controls = useMemo(
        () => ({
            play: store.play,
            pause: store.pause,
            togglePlayPause: store.togglePlayPause,
            stop: store.stop,
            setVolume: store.setVolume,
            fade: store.fade,
            mute: store.mute,
            unmute: store.unmute,
            toggleMute: store.toggleMute,
            setRate: store.setRate,
            seek: store.seek,
            loopOn: store.loopOn,
            loopOff: store.loopOff,
            toggleLoop: store.toggleLoop,
            getPosition: store.getPosition,
            cleanup: store.destroy
        }),
        [store]
    )

    return {
        ...state,
        ...controls,
        player: store.sound,
        src: store.src,
        load: src ? undefined : store.load
    }
}
