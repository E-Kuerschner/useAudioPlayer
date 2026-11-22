import { readdir, readFile, stat, writeFile } from "node:fs/promises"
import { createRequire } from "node:module"
import path from "node:path"
import type * as TS from "typescript"
import { migrateSource, type Change, type Warning } from "./transform"

const USAGE = `Usage: npx react-use-audio-player migrate <paths...> [--dry-run]

Upgrades code from react-use-audio-player v4 to v5.

  <paths...>   Files or directories to migrate (directories are searched recursively)
  --dry-run    Report what would change without writing any files

Requires the "typescript" package to be installed in your project (it is used to parse JS and TS).
Commit or back up your work first, then review the changes with your version control.`

const EXTENSIONS = /\.(?:[cm]?[jt]sx?)$/
const IGNORED_DIRECTORIES = new Set(["node_modules", ".git", "dist", "build", ".next", "coverage"])
/** Only files mentioning the package or howler can need changes */
const RELEVANT = /react-use-audio-player|howler/

const color = (code: number) => (text: string) =>
    process.stdout.isTTY ? `\u001b[${code}m${text}\u001b[0m` : text
const green = color(32)
const yellow = color(33)
const dim = color(2)
const bold = color(1)

/** Loads the project's own TypeScript so the package itself stays dependency free */
async function loadTypeScript(): Promise<typeof TS> {
    const fromProject = createRequire(path.join(process.cwd(), "package.json"))
    try {
        return fromProject("typescript") as typeof TS
    } catch {
        try {
            const imported = (await import("typescript")) as { default?: typeof TS } & typeof TS
            return imported.default ?? imported
        } catch {
            throw new Error(
                'The migration needs the "typescript" package to parse your code. Install it with `npm install -D typescript` and run the command again.'
            )
        }
    }
}

async function collectFiles(target: string, files: string[] = []): Promise<string[]> {
    const info = await stat(target)
    if (info.isFile()) {
        if (EXTENSIONS.test(target) && !target.endsWith(".d.ts")) files.push(target)
        return files
    }

    for (const entry of await readdir(target, { withFileTypes: true })) {
        if (entry.isDirectory() && IGNORED_DIRECTORIES.has(entry.name)) continue
        await collectFiles(path.join(target, entry.name), files)
    }
    return files
}

async function main(args: string[]) {
    const [command, ...rest] = args
    if (command !== "migrate" || rest.includes("--help") || rest.includes("-h")) {
        console.log(USAGE)
        process.exitCode = command === undefined || command === "--help" || command === "-h" ? 0 : 1
        return
    }

    const dryRun = rest.includes("--dry-run")
    const targets = rest.filter((arg) => !arg.startsWith("--"))
    if (targets.length === 0) {
        console.log(USAGE)
        process.exitCode = 1
        return
    }

    const ts = await loadTypeScript()
    const files = (await Promise.all(targets.map((target) => collectFiles(path.resolve(target))))).flat()

    console.log(bold("react-use-audio-player: migrating v4 -> v5") + (dryRun ? dim(" (dry run)") : ""))
    console.log(dim(`Scanning ${files.length} file(s)\n`))

    let changedFiles = 0
    let changeCount = 0
    let warningCount = 0

    for (const file of files) {
        const source = await readFile(file, "utf8")
        if (!RELEVANT.test(source)) continue

        const { code, changes, warnings } = migrateSource(source, file, ts)
        if (changes.length === 0 && warnings.length === 0) continue

        const relative = path.relative(process.cwd(), file)
        if (code !== source) {
            changedFiles += 1
            if (!dryRun) await writeFile(file, code)
        }
        changeCount += changes.length
        warningCount += warnings.length
        report(relative, changes, warnings)
    }

    console.log(
        `\n${changedFiles} file(s) ${dryRun ? "would change" : "changed"}, ${changeCount} change(s), ${warningCount} item(s) to review.`
    )
    console.log(
        dim(
            "The codemod follows the `player` returned by the hooks within each file. Also review any `player` passed\n" +
                "through props or other modules. Full guide: https://e-kuerschner.github.io/useAudioPlayer/docs/migrating-to-v5"
        )
    )
}

function report(file: string, changes: Change[], warnings: Warning[]) {
    console.log(bold(file))
    for (const { line, description } of changes) {
        console.log(`  ${green("✔")} ${dim(`${line}:`)} ${description}`)
    }
    for (const { line, message } of warnings) {
        console.log(`  ${yellow("⚠")} ${dim(`${line}:`)} ${message}`)
    }
}

main(process.argv.slice(2)).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
})
