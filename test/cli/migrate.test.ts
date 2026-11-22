import { execFile } from "node:child_process"
import { mkdtemp, readFile, rm, writeFile, mkdir } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { promisify } from "node:util"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

const run = promisify(execFile)
const CLI = path.resolve(__dirname, "../../dist/cli/migrate.js")

const SOURCE = `import { useAudioPlayer } from "react-use-audio-player"
export function Player() {
    const { player, load } = useAudioPlayer()
    load("/a.mp3", { html5: true })
    return player?.volume()
}
`

describe("migrate CLI (built)", () => {
    let project: string

    beforeEach(async () => {
        project = await mkdtemp(path.join(tmpdir(), "ruap-migrate-"))
        await writeFile(path.join(project, "package.json"), "{}")
        await mkdir(path.join(project, "src/node_modules"), { recursive: true })
        await writeFile(path.join(project, "src/Player.tsx"), SOURCE)
        await writeFile(path.join(project, "src/node_modules/ignored.ts"), SOURCE)
    })

    afterEach(async () => {
        await rm(project, { recursive: true, force: true })
    })

    it("reports without writing in a dry run", async () => {
        const { stdout } = await run("node", [CLI, "migrate", "src", "--dry-run"], { cwd: project })
        expect(stdout).toContain("1 file(s) would change, 2 change(s)")
        expect(await readFile(path.join(project, "src/Player.tsx"), "utf8")).toBe(SOURCE)
    })

    it("rewrites files and skips node_modules", async () => {
        const { stdout } = await run("node", [CLI, "migrate", "src"], { cwd: project })
        expect(stdout).toContain("1 file(s) changed")

        const migrated = await readFile(path.join(project, "src/Player.tsx"), "utf8")
        expect(migrated).toContain('load("/a.mp3", { stream: true })')
        expect(migrated).toContain("return player?.volume\n")
        expect(await readFile(path.join(project, "src/node_modules/ignored.ts"), "utf8")).toBe(SOURCE)
    })

    it("prints usage for unknown commands", async () => {
        await expect(run("node", [CLI, "upgrade"], { cwd: project })).rejects.toMatchObject({
            stdout: expect.stringContaining("Usage: npx react-use-audio-player migrate")
        })
    })
})
