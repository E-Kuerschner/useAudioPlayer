import { act } from "react"
import { hydrateRoot } from "react-dom/client"
import { expect, it, vi } from "vitest"
import { createToneUrl, grantUserActivation } from "./fixtures"
import { HydrationApp, SERVER_HTML } from "./ssr/HydrationApp"

// tells React this environment wraps updates in act()
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

it("hydrates server markup without a mismatch, then loads and plays", async () => {
    await grantUserActivation()
    const src = createToneUrl(2)
    const container = document.createElement("div")
    container.innerHTML = SERVER_HTML
    document.body.appendChild(container)

    const recoverableErrors: unknown[] = []
    const consoleError = vi.spyOn(console, "error")

    let root: ReturnType<typeof hydrateRoot> | undefined
    await act(async () => {
        root = hydrateRoot(container, <HydrationApp src={src} />, {
            onRecoverableError: (error) => recoverableErrors.push(error)
        })
    })

    expect(recoverableErrors).toEqual([])
    expect(consoleError.mock.calls.map((call) => String(call[0]).slice(0, 400))).toEqual([])

    const button = container.querySelector("button")!
    await expect.poll(() => button.disabled).toBe(false)
    await act(async () => button.click())
    await expect.poll(() => button.textContent).toBe("Pause")

    act(() => root?.unmount())
    container.remove()
    consoleError.mockRestore()
})
