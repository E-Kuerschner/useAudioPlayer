# react-use-audio-player

A React hook for building custom audio controls. It keeps your components in sync with playback, using a small,
dependency-free engine built on the browser's Web Audio API.

![Version](https://img.shields.io/npm/v/react-use-audio-player)
![CI](https://github.com/E-Kuerschner/useAudioPlayer/actions/workflows/CI.yml/badge.svg)
![npm bundle size](https://img.shields.io/bundlephobia/minzip/react-use-audio-player)
<a href="https://buymeacoffee.com/erichk" title="Donate to this project using Buy Me A Coffee"><img src="https://img.shields.io/badge/buy%20me%20a%20coffee-donate-yellow.svg" alt="Buy Me A Coffee donate button" /></a>

**[Documentation](https://e-kuerschner.github.io/useAudioPlayer/docs/introduction)** ·
**[Demos](https://e-kuerschner.github.io/useAudioPlayer/demos)** ·
**[Migrating to v5](https://e-kuerschner.github.io/useAudioPlayer/docs/migrating-to-v5)**

## Install

```bash
npm install react-use-audio-player
```

Requires React 18 or newer.

## Example

```tsx
import { useAudioPlayer } from "react-use-audio-player"

function PlayButton() {
    const { togglePlayPause, isPlaying, isReady } = useAudioPlayer("/song.mp3")

    return (
        <button onClick={togglePlayPause} disabled={!isReady}>
            {isPlaying ? "Pause" : "Play"}
        </button>
    )
}
```

## Features

- **State that stays in sync**: `isPlaying`, `duration`, `volume`, `isLooping` and more re-render your UI when the audio changes
- **Bring your own UI**: no components or styles, just state and controls
- **Load on mount or on demand**: pass a URL to the hook, or call `load(url, options)` later
- **Share one sound** across components with `AudioPlayerProvider` and `useAudioPlayerContext`
- **Streaming**: start long files and live radio immediately with `stream: true`
- **Handles browser autoplay rules**: blocked playback starts on the user's first interaction
- **Zero dependencies**, written in TypeScript, works with server rendering (including the Next.js App Router) and React StrictMode

## API at a glance

```tsx
const {
    // state
    src, isUnloaded, isLoading, isReady, isPlaying, isPaused, isStopped,
    duration, volume, isMuted, rate, isLooping, error,
    // controls
    load, play, pause, togglePlayPause, stop, seek, getPosition,
    setVolume, fade, mute, unmute, toggleMute, setRate,
    loopOn, loopOff, toggleLoop, cleanup,
    // escape hatch
    player
} = useAudioPlayer()
```

Every field is described in the [AudioPlayer reference](https://e-kuerschner.github.io/useAudioPlayer/docs/audio-player).

## Upgrading from v4

v5 replaces howler.js with a native engine. For most apps the upgrade is just a version bump. If you use the `player`
escape hatch or the `html5` option, the included codemod updates your code:

```bash
npm install react-use-audio-player@5
npx react-use-audio-player migrate src
```

See the [migration guide](https://e-kuerschner.github.io/useAudioPlayer/docs/migrating-to-v5) for details.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to set up the project and run the tests.

## License

MIT
