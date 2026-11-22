import { useEffect, useState } from "react"

/** Polls the playhead once per animation frame (the recipe from the package README) */
export function usePlaybackPosition(getPosition: () => number) {
    const [position, setPosition] = useState(getPosition)

    useEffect(() => {
        let frame = requestAnimationFrame(function tick() {
            setPosition(getPosition())
            frame = requestAnimationFrame(tick)
        })
        return () => cancelAnimationFrame(frame)
    }, [getPosition])

    return position
}
