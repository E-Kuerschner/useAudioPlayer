import { useEffect } from "react"
import { useLocation } from "react-router-dom"

/**
 * Scrolls to the top on navigation, or to the element named by the URL hash.
 * Docs content loads lazily, so the hash target is retried briefly until it exists.
 */
export function ScrollManager() {
    const { pathname, hash } = useLocation()

    useEffect(() => {
        if (!hash) {
            window.scrollTo(0, 0)
            return
        }

        let attempts = 0
        const timer = setInterval(() => {
            const target = document.getElementById(decodeURIComponent(hash.slice(1)))
            if (target || ++attempts > 20) {
                clearInterval(timer)
                target?.scrollIntoView()
            }
        }, 50)
        return () => clearInterval(timer)
    }, [pathname, hash])

    return null
}
