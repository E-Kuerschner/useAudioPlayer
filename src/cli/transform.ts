import type * as TS from "typescript"

/**
 * The v4 -> v5 codemod.
 *
 * Works on a single source file with the TypeScript parser (which also understands JS and JSX) and
 * applies minimal text edits at node positions, so formatting and comments are left untouched.
 * Anything that cannot be migrated safely is reported as a warning for manual review instead.
 *
 * The analysis is syntactic: it follows values returned by `useAudioPlayer` / `useAudioPlayerContext`
 * through destructuring and simple assignments within a file. A `player` passed through props or
 * other files is not tracked; the summary tells users to review those by hand.
 */

export interface Change {
    line: number
    description: string
}

export interface Warning {
    line: number
    message: string
}

export interface MigrationResult {
    code: string
    changes: Change[]
    warnings: Warning[]
}

interface Edit {
    start: number
    end: number
    text: string
}

const HOOKS = new Set(["useAudioPlayer", "useAudioPlayerContext"])

/** Howl getters called with no arguments -> AudioSound property */
const GETTERS: Record<string, string> = {
    volume: "volume",
    rate: "rate",
    mute: "muted",
    loop: "loop",
    seek: "position",
    playing: "isPlaying",
    duration: "duration",
    state: "state"
}

/** Howl setters called with one argument -> AudioSound method */
const SETTERS: Record<string, string> = {
    volume: "setVolume",
    rate: "setRate",
    mute: "setMuted",
    loop: "setLoop",
    seek: "seek"
}

/** Methods with the same name and arguments on Howl and AudioSound */
const UNCHANGED_METHODS = new Set(["play", "pause", "stop", "fade", "unload", "on", "once", "off"])

/** AudioSound members that did not exist on Howl; accessing them needs no change */
const AUDIO_SOUND_MEMBERS = new Set([
    "src", "engineKind", "isPlaying", "position", "muted", "setVolume", "setRate",
    "setMuted", "setLoop", "listenerCount"
])

export function migrateSource(
    source: string,
    fileName: string,
    ts: typeof TS
): MigrationResult {
    const sourceFile = ts.createSourceFile(
        fileName,
        source,
        ts.ScriptTarget.Latest,
        true,
        scriptKind(fileName, ts)
    )

    const edits: Edit[] = []
    const changes: Change[] = []
    const warnings: Warning[] = []
    const lineOf = (node: TS.Node) =>
        sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1
    const change = (node: TS.Node, description: string, edit: Edit) => {
        edits.push(edit)
        changes.push({ line: lineOf(node), description })
    }
    const warn = (node: TS.Node, message: string) =>
        warnings.push({ line: lineOf(node), message })

    // ----- pass 1: find the names bound to hook results, players and load functions -----

    /** variables holding the whole AudioPlayer (e.g. `const audio = useAudioPlayer()`) */
    const resultNames = new Set<string>()
    /** variables holding the AudioSound (e.g. `const { player } = useAudioPlayer()`) */
    const playerNames = new Set<string>()
    /** variables holding `load` (e.g. `const { load: loadSong } = useAudioPlayer()`) */
    const loadNames = new Set<string>(["load"])
    /** variables declared as AudioLoadOptions */
    const optionNames = new Set<string>()

    const isHookCall = (node: TS.Expression | undefined): boolean => {
        if (!node || !ts.isCallExpression(node)) return false
        const callee = node.expression
        if (ts.isIdentifier(callee)) return HOOKS.has(callee.text)
        return ts.isPropertyAccessExpression(callee) && HOOKS.has(callee.name.text)
    }

    const isPlayerExpression = (node: TS.Expression): boolean => {
        if (ts.isIdentifier(node)) return playerNames.has(node.text)
        if (ts.isPropertyAccessExpression(node) && node.name.text === "player") {
            const owner = node.expression
            return (ts.isIdentifier(owner) && resultNames.has(owner.text)) || isHookCall(owner)
        }
        if (ts.isNonNullExpression(node) || ts.isParenthesizedExpression(node)) {
            return isPlayerExpression(node.expression)
        }
        return false
    }

    const collectBindings = (node: TS.Node) => {
        if (ts.isVariableDeclaration(node)) {
            const init = node.initializer
            if (isHookCall(init)) {
                if (ts.isIdentifier(node.name)) {
                    resultNames.add(node.name.text)
                } else if (ts.isObjectBindingPattern(node.name)) {
                    for (const element of node.name.elements) {
                        if (!ts.isIdentifier(element.name)) continue
                        if (element.dotDotDotToken) {
                            resultNames.add(element.name.text)
                            continue
                        }
                        const key = element.propertyName && ts.isIdentifier(element.propertyName)
                            ? element.propertyName.text
                            : element.name.text
                        if (key === "player") playerNames.add(element.name.text)
                        if (key === "load") loadNames.add(element.name.text)
                    }
                }
            } else if (init && ts.isIdentifier(node.name) && isPlayerExpression(init)) {
                playerNames.add(node.name.text)
            }

            if (
                ts.isIdentifier(node.name) &&
                node.type &&
                ts.isTypeReferenceNode(node.type) &&
                node.type.typeName.getText(sourceFile) === "AudioLoadOptions"
            ) {
                optionNames.add(node.name.text)
            }
        }
        ts.forEachChild(node, collectBindings)
    }
    // run twice so `const p = audio.player` is found even when declared before use sites
    collectBindings(sourceFile)
    collectBindings(sourceFile)

    // ----- pass 2: rewrite -----

    const isLoadOptionsLiteral = (node: TS.ObjectLiteralExpression): boolean => {
        const parent = node.parent
        if (ts.isCallExpression(parent) && parent.arguments[1] === node) {
            const callee = parent.expression
            if (ts.isIdentifier(callee)) {
                return HOOKS.has(callee.text) || loadNames.has(callee.text)
            }
            if (ts.isPropertyAccessExpression(callee)) {
                return callee.name.text === "load" || HOOKS.has(callee.name.text)
            }
        }
        if (ts.isVariableDeclaration(parent) && parent.initializer === node) {
            return ts.isIdentifier(parent.name) && optionNames.has(parent.name.text)
        }
        return false
    }

    const migrateHtml5Option = (node: TS.Node) => {
        if (ts.isObjectLiteralExpression(node) && isLoadOptionsLiteral(node)) {
            for (const property of node.properties) {
                if (ts.isPropertyAssignment(property) && propertyName(property.name, ts) === "html5") {
                    change(property, "renamed load option `html5` to `stream`", {
                        start: property.name.getStart(sourceFile),
                        end: property.name.getEnd(),
                        text: "stream"
                    })
                } else if (ts.isShorthandPropertyAssignment(property) && property.name.text === "html5") {
                    change(property, "renamed load option `html5` to `stream`", {
                        start: property.getStart(sourceFile),
                        end: property.getEnd(),
                        text: "stream: html5"
                    })
                }
            }
        }

        // options.html5 = true, where options is declared as AudioLoadOptions
        if (
            ts.isPropertyAccessExpression(node) &&
            node.name.text === "html5" &&
            ts.isIdentifier(node.expression) &&
            optionNames.has(node.expression.text)
        ) {
            change(node, "renamed load option `html5` to `stream`", {
                start: node.name.getStart(sourceFile),
                end: node.name.getEnd(),
                text: "stream"
            })
        }
    }

    const migratePlayerCall = (call: TS.CallExpression, access: TS.PropertyAccessExpression) => {
        const method = access.name.text
        const argCount = call.arguments.length

        if (argCount === 0 && method in GETTERS) {
            const property = GETTERS[method]
            change(call, `\`player.${method}()\` -> \`player.${property}\``, {
                start: access.name.getStart(sourceFile),
                end: call.getEnd(),
                text: property
            })
            return
        }

        if (argCount === 1 && method in SETTERS) {
            const setter = SETTERS[method]
            if (setter !== method) {
                change(call, `\`player.${method}(value)\` -> \`player.${setter}(value)\``, {
                    start: access.name.getStart(sourceFile),
                    end: access.name.getEnd(),
                    text: setter
                })
            }
            return
        }

        if (method in GETTERS || method in SETTERS) {
            warn(call, `\`player.${method}(...)\` passes a Howler sound id, which AudioSound does not support. Remove the id argument.`)
            return
        }

        if (method === "play" && argCount > 0) {
            warn(call, "`player.play(...)` with an argument (a sprite or sound id) is not supported. AudioSound#play takes no arguments.")
            return
        }

        if (method === "on" || method === "once" || method === "off") {
            migrateListener(call, method)
            return
        }

        if (!UNCHANGED_METHODS.has(method) && !AUDIO_SOUND_MEMBERS.has(method)) {
            warn(call, `\`player.${method}()\` is a Howler feature with no AudioSound equivalent. See the migration guide.`)
        }
    }

    const migrateListener = (call: TS.CallExpression, method: string) => {
        const [eventArg, listener] = call.arguments
        if (listener && (ts.isArrowFunction(listener) || ts.isFunctionExpression(listener)) && listener.parameters.length > 0) {
            const event = eventArg && ts.isStringLiteralLike(eventArg) ? `"${eventArg.text}" ` : ""
            warn(call, `The ${event}listener takes parameters. Howler passed a sound id first; AudioSound passes the event's value (e.g. the position for "seek", an AudioError for "loaderror"). Check the parameters.`)
        }
        if (call.arguments.length > 2) {
            warn(call, `\`player.${method}(event, listener, id)\`: sound ids are not supported. Remove the third argument.`)
        }
        // Howl#on returned the Howl for chaining; AudioSound#on returns an unsubscribe function
        const parent = call.parent
        if (method !== "off" && ts.isPropertyAccessExpression(parent) && parent.expression === call) {
            warn(call, `\`player.${method}(...)\` now returns an unsubscribe function instead of the sound, so calls can no longer be chained.`)
        }
    }

    const visit = (node: TS.Node) => {
        migrateHtml5Option(node)

        if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && isPlayerExpression(node.expression.expression)) {
            migratePlayerCall(node, node.expression)
        } else if (
            ts.isPropertyAccessExpression(node) &&
            isPlayerExpression(node.expression) &&
            node.name.text.startsWith("_") &&
            !(ts.isCallExpression(node.parent) && node.parent.expression === node)
        ) {
            warn(node, `\`player.${node.name.text}\` is a Howler internal and does not exist on AudioSound.`)
        }

        ts.forEachChild(node, visit)
    }
    visit(sourceFile)

    migrateHowlerImports(sourceFile, ts, change, warn)

    return { code: applyEdits(source, edits), changes, warnings }
}

/**
 * `import type { Howl } from "howler"` used only to type the player -> AudioSound.
 * Other uses of howler are left alone and reported, since the app may depend on howler directly.
 */
function migrateHowlerImports(
    sourceFile: TS.SourceFile,
    ts: typeof TS,
    change: (node: TS.Node, description: string, edit: Edit) => void,
    warn: (node: TS.Node, message: string) => void
) {
    for (const statement of sourceFile.statements) {
        if (
            !ts.isImportDeclaration(statement) ||
            !ts.isStringLiteral(statement.moduleSpecifier) ||
            statement.moduleSpecifier.text !== "howler"
        ) {
            continue
        }

        const bindings = statement.importClause?.namedBindings
        const onlyHowl =
            !statement.importClause?.name &&
            bindings &&
            ts.isNamedImports(bindings) &&
            bindings.elements.length === 1 &&
            !bindings.elements[0].propertyName &&
            bindings.elements[0].name.text === "Howl"

        if (onlyHowl) {
            const references: TS.Identifier[] = []
            let usedAsValue = false
            const scan = (node: TS.Node) => {
                if (ts.isIdentifier(node) && node.text === "Howl" && node.parent !== bindings.elements[0]) {
                    if (ts.isTypeReferenceNode(node.parent) && node.parent.typeName === node) {
                        references.push(node)
                    } else {
                        usedAsValue = true
                    }
                }
                ts.forEachChild(node, scan)
            }
            scan(sourceFile)

            if (!usedAsValue) {
                change(statement, 'replaced the `Howl` type from "howler" with `AudioSound`', {
                    start: statement.getStart(sourceFile),
                    end: statement.getEnd(),
                    text: 'import type { AudioSound } from "react-use-audio-player"'
                })
                for (const reference of references) {
                    change(reference, "`Howl` -> `AudioSound`", {
                        start: reference.getStart(sourceFile),
                        end: reference.getEnd(),
                        text: "AudioSound"
                    })
                }
                continue
            }
        }

        warn(statement, 'This file imports "howler" directly. v5 no longer installs howler: add it to your own dependencies if you still use it. If it only types the `player`, use `AudioSound` from "react-use-audio-player" instead.')
    }
}

function propertyName(name: TS.PropertyName, ts: typeof TS): string | undefined {
    if (ts.isIdentifier(name) || ts.isStringLiteral(name)) return name.text
    return undefined
}

function scriptKind(fileName: string, ts: typeof TS): TS.ScriptKind {
    if (/\.tsx$/.test(fileName)) return ts.ScriptKind.TSX
    if (/\.[cm]?ts$/.test(fileName)) return ts.ScriptKind.TS
    if (/\.jsx$/.test(fileName)) return ts.ScriptKind.JSX
    return ts.ScriptKind.JSX // .js files commonly contain JSX in React projects
}

function applyEdits(source: string, edits: Edit[]): string {
    const sorted = [...edits].sort((a, b) => b.start - a.start)
    let result = source
    let previousStart = Infinity
    for (const edit of sorted) {
        // skip an edit that overlaps one already applied (later in the file)
        if (edit.end > previousStart) continue
        result = result.slice(0, edit.start) + edit.text + result.slice(edit.end)
        previousStart = edit.start
    }
    return result
}
