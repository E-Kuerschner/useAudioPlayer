export const formatTime = (seconds: number) => {
    if (!Number.isFinite(seconds)) return "--:--"
    const minutes = Math.floor(seconds / 60)
    const rest = Math.floor(seconds % 60)
    return `${minutes}:${rest.toString().padStart(2, "0")}`
}
