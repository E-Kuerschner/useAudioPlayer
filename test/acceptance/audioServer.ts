import {
    createServer,
    type IncomingMessage,
    type ServerResponse
} from "node:http"
import type { AddressInfo } from "node:net"
import type { Plugin } from "vite"
import type { TestProject } from "vitest/node"

import { createWav, type Segment } from "./wav"

/**
 * Serves generated audio over real HTTP, so the suite covers downloads, errors, range requests and
 * live streams without committing binary fixtures. URLs are built by ./audioUrls.
 *
 *   /test-audio/<hz>x<seconds>[_<hz>x<seconds>...].wav   tones played one after another
 *   /test-audio/live                                     never ends and has no known length
 *
 * Query parameters: `delay=<ms>` postpones the response.
 */
function handleRequest(req: IncomingMessage, res: ServerResponse): boolean {
    const url = new URL(req.url ?? "/", "http://localhost")
    if (!url.pathname.startsWith("/test-audio/")) return false

    const name = url.pathname.slice("/test-audio/".length)
    if (name === "live") {
        sendLiveStream(res)
        return true
    }

    const segments = parseSegments(name)
    if (!segments) {
        res.writeHead(404).end()
        return true
    }

    const delay = Number(url.searchParams.get("delay") ?? 0)
    setTimeout(() => sendFile(req, res, createWav(segments)), delay)
    return true
}

function parseSegments(name: string): Segment[] | null {
    const match = /^(\d+x[\d.]+(?:_\d+x[\d.]+)*?)(?:\.wav)?$/.exec(name)
    return (
        match &&
        match[1].split("_").map((part) => {
            const [frequency, seconds] = part.split("x").map(Number)
            return { frequency, seconds }
        })
    )
}

function sendFile(req: IncomingMessage, res: ServerResponse, file: Buffer) {
    res.setHeader("Content-Type", "audio/wav")
    res.setHeader("Accept-Ranges", "bytes")

    // media elements can only seek when the server supports range requests
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? "")
    if (!range) {
        res.setHeader("Content-Length", file.length)
        res.end(file)
        return
    }

    const start = Number(range[1])
    const end = range[2] ? Number(range[2]) : file.length - 1
    const body = file.subarray(start, end + 1)
    res.writeHead(206, {
        "Content-Range": `bytes ${start}-${start + body.length - 1}/${file.length}`,
        "Content-Length": body.length
    })
    res.end(body)
}

function sendLiveStream(res: ServerResponse) {
    const second = createWav([{ frequency: 400, seconds: 1 }])
    const header = Buffer.from(second.subarray(0, 44))
    // the largest possible size is how WAV streams say "unknown length"
    header.writeUInt32LE(0xffffffff, 4)
    header.writeUInt32LE(0xffffffff, 40)
    const samples = second.subarray(44)

    res.writeHead(200, { "Content-Type": "audio/wav" })
    res.write(header)
    for (let i = 0; i < 5; i++) res.write(samples)
    const timer = setInterval(() => res.write(samples), 500)
    res.on("close", () => clearInterval(timer))
}

/** Serves the audio from the same origin as the tests */
export const audioServer = (): Plugin => ({
    name: "acceptance-audio-server",
    configureServer(server) {
        server.middlewares.use((req, res, next) => {
            if (!handleRequest(req, res)) next()
        })
    }
})

/** Vitest global setup: serves the same audio from another origin that sends no CORS headers */
export default async function setup(project: TestProject) {
    const server = createServer((req, res) => {
        if (!handleRequest(req, res)) res.writeHead(404).end()
    })
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
    const { port } = server.address() as AddressInfo
    project.provide("crossOriginServer", `http://127.0.0.1:${port}`)

    return () => {
        server.closeAllConnections()
        server.close()
    }
}

declare module "vitest" {
    export interface ProvidedContext {
        /** Origin of an audio server that sends no CORS headers */
        crossOriginServer: string
        /** Which version of the package `react-use-audio-player` resolves to in this run */
        libraryVersion: "v4" | "v5"
    }
}
