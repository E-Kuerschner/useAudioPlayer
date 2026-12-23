import { BufferSourceEngine } from "./BufferSourceEngine"
import { MediaElementEngine } from "./MediaElementEngine"
import type {
    EngineSettings,
    PlaybackEngine,
    PlaybackEngineDelegate,
    PlaybackEngineKind
} from "./PlaybackEngine"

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
        case "stream":
            return new MediaElementEngine(src, engineSettings, delegate)
        case "buffer":
            return new BufferSourceEngine(src, engineSettings, delegate)
    }
}
