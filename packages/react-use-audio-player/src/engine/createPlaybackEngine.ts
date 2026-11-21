import { MediaElementEngine } from "./MediaElementEngine"
import type {
    EngineSettings,
    PlaybackEngine,
    PlaybackEngineDelegate,
    PlaybackEngineKind
} from "./PlaybackEngine"
import { WebAudioEngine } from "./WebAudioEngine"

/** Factory selecting the playback strategy for a sound */
export function createPlaybackEngine(
    kind: PlaybackEngineKind,
    src: string,
    settings: EngineSettings,
    delegate: PlaybackEngineDelegate
): PlaybackEngine {
    // engines own a private copy of the settings
    const engineSettings = { ...settings }

    switch (kind) {
        case "html5":
            return new MediaElementEngine(src, engineSettings, delegate)
        case "webaudio":
            return new WebAudioEngine(src, engineSettings, delegate)
    }
}
