import ts from "typescript"
import { describe, expect, it } from "vitest"
import { migrateSource } from "../../src/cli/transform"

const migrate = (source: string, fileName = "Player.tsx") => migrateSource(source, fileName, ts)

describe("player (Howl -> AudioSound)", () => {
    it("turns getter calls into properties and renames setters", () => {
        const { code, changes, warnings } = migrate(`
import { useAudioPlayer } from "react-use-audio-player"
function Player() {
    const { player } = useAudioPlayer("/a.mp3")
    const v = player.volume()
    player.volume(0.5)
    player.rate(2); const r = player.rate()
    player.mute(true); const m = player.mute()
    player.loop(false); const l = player.loop()
    const pos = player.seek(); player.seek(10)
    const p = player.playing(), d = player.duration(), s = player.state()
    player.play(); player.pause(); player.stop(); player.fade(1, 0, 100); player.unload()
}`)
        expect(code).toContain("const v = player.volume\n")
        expect(code).toContain("player.setVolume(0.5)")
        expect(code).toContain("player.setRate(2); const r = player.rate\n")
        expect(code).toContain("player.setMuted(true); const m = player.muted\n")
        expect(code).toContain("player.setLoop(false); const l = player.loop\n")
        expect(code).toContain("const pos = player.position; player.seek(10)")
        expect(code).toContain("const p = player.isPlaying, d = player.duration, s = player.state\n")
        expect(code).toContain("player.play(); player.pause(); player.stop(); player.fade(1, 0, 100); player.unload()")
        expect(changes).toHaveLength(12)
        expect(warnings).toEqual([])
    })

    it("follows aliases, hook results, rest elements, optional chaining and the context hook", () => {
        const { code } = migrate(`
const { player: sound } = useAudioPlayerContext()
const audio = useAudioPlayer()
const { load, ...song } = useAudioPlayer()
const alias = audio.player
sound?.volume(1)
audio.player?.rate()
song.player!.mute(true)
alias.playing()
`)
        expect(code).toContain("sound?.setVolume(1)")
        expect(code).toContain("audio.player?.rate\n")
        expect(code).toContain("song.player!.setMuted(true)")
        expect(code).toContain("alias.isPlaying\n")
    })

    it("leaves calls on unrelated objects alone", () => {
        const source = `
const { player } = useAudioPlayer()
const video = document.querySelector("video")
video.volume(1)
someLibrary.player.volume()
`
        const { code, changes } = migrate(source)
        expect(code).toBe(source)
        expect(changes).toEqual([])
    })

    it("warns about sound ids, sprites, Howler-only features and internals", () => {
        const { warnings, code } = migrate(`
const { player } = useAudioPlayer()
player.volume(0.5, id)
player.play("intro")
player.pos(1, 2, 3)
const node = player._sounds[0]._node
`)
        expect(warnings.map((w) => w.line)).toEqual([3, 4, 5, 6])
        expect(warnings[0].message).toMatch(/sound id/)
        expect(warnings[1].message).toMatch(/sprite/)
        expect(warnings[2].message).toMatch(/no AudioSound equivalent/)
        expect(warnings[3].message).toMatch(/internal/)
        expect(code).toContain("player.volume(0.5, id)")
    })

    it("warns about listeners whose arguments changed and about chaining", () => {
        const { warnings } = migrate(`
const { player } = useAudioPlayer()
player.on("loaderror", (id, error) => console.log(error))
player.on("end", () => {})
player.once("play", () => {}).on("pause", () => {})
`)
        expect(warnings).toHaveLength(2)
        expect(warnings[0]).toMatchObject({ line: 3, message: expect.stringMatching(/"loaderror" listener takes parameters/) })
        expect(warnings[1]).toMatchObject({ line: 5, message: expect.stringMatching(/unsubscribe/) })
    })
})

describe("html5 -> stream", () => {
    it("renames the option in hook calls, load calls, aliased load and typed option objects", () => {
        const { code, changes } = migrate(`
import { useAudioPlayer, type AudioLoadOptions } from "react-use-audio-player"
const a = useAudioPlayer("/s.mp3", { html5: true, autoplay: true })
const { load: loadSong } = useAudioPlayer()
const { load } = useAudioPlayerContext()
load("/s", { html5, format: "mp3" })
loadSong("/s", { "html5": false })
const options: AudioLoadOptions = { html5: true }
options.html5 = true
`)
        expect(code).toContain('useAudioPlayer("/s.mp3", { stream: true, autoplay: true })')
        expect(code).toContain('load("/s", { stream: html5, format: "mp3" })')
        expect(code).toContain('loadSong("/s", { stream: false })')
        expect(code).toContain("const options: AudioLoadOptions = { stream: true }")
        expect(code).toContain("options.stream = true")
        expect(changes).toHaveLength(5)
    })

    it("does not touch html5 properties unrelated to the player", () => {
        const source = `
const config = { html5: true }
new Howl({ src: "a.mp3", html5: true })
`
        expect(migrate(source).code).toBe(source)
    })
})

describe("howler imports", () => {
    it("replaces a type-only Howl import with AudioSound", () => {
        const { code } = migrate(`
import { Howl } from "howler"
type Props = { player: Howl | null }
function f(p: Howl) {}
`)
        expect(code).toContain('import type { AudioSound } from "react-use-audio-player"')
        expect(code).toContain("type Props = { player: AudioSound | null }")
        expect(code).toContain("function f(p: AudioSound) {}")
        expect(code).not.toContain("howler")
    })

    it("keeps and reports howler imports that are used at runtime", () => {
        const source = `
import { Howl, Howler } from "howler"
const sound = new Howl({ src: "a.mp3" })
`
        const { code, warnings } = migrate(source)
        expect(code).toBe(source)
        expect(warnings).toHaveLength(1)
        expect(warnings[0].message).toMatch(/no longer installs howler/)
    })
})

it("is idempotent", () => {
    const source = `
const { player, load } = useAudioPlayer()
player.volume(0.5)
load("/a.mp3", { html5: true })
`
    const once = migrate(source).code
    const twice = migrate(once)
    expect(twice.code).toBe(once)
    expect(twice.changes).toEqual([])
})

it("parses plain JavaScript with JSX", () => {
    const { code } = migrate(
        `const { player } = useAudioPlayer(); const el = <button onClick={() => player.mute(true)} />`,
        "Player.js"
    )
    expect(code).toContain("player.setMuted(true)")
})
