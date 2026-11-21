import { Link } from "react-router-dom"

const demos = [
    {
        to: "/fullFeatures",
        name: "Full Features",
        description:
            "Load tracks with initial settings, then seek, loop, fade, mute and change volume and rate."
    },
    {
        to: "/declarative",
        name: "Declarative",
        description:
            "Pass the src straight to useAudioPlayer; changing it loads the new track."
    },
    {
        to: "/crossFader",
        name: "Cross Fader",
        description: "Two independent players mixed with a single slider."
    },
    {
        to: "/streaming",
        name: "Streaming",
        description: "Live internet radio through the HTML5 audio backend."
    }
]

const Home = () => {
    return (
        <div className="max-w-3xl mx-auto flex flex-col gap-10">
            <header className="flex flex-col gap-4">
                <h1 className="text-4xl font-bold">react-use-audio-player</h1>
                <p className="text-lg text-gray-700">
                    A React hook for building custom audio controls. State
                    stays in sync with playback, powered by a small,
                    dependency-free Web Audio engine.
                </p>
                <pre className="bg-gray-900 text-gray-100 rounded-md p-4 text-sm overflow-x-auto">
                    npm install react-use-audio-player
                </pre>
                <nav className="flex gap-6 underline">
                    <a href="https://github.com/E-Kuerschner/useAudioPlayer">
                        GitHub
                    </a>
                    <a href="https://www.npmjs.com/package/react-use-audio-player">
                        npm
                    </a>
                    <a href="https://github.com/E-Kuerschner/useAudioPlayer/tree/main/packages/react-use-audio-player#readme">
                        Docs
                    </a>
                </nav>
            </header>

            <section className="flex flex-col gap-4">
                <h2 className="text-2xl font-semibold">Interactive demos</h2>
                <ul className="grid gap-4 sm:grid-cols-2">
                    {demos.map((demo) => (
                        <li key={demo.to}>
                            <Link
                                to={demo.to}
                                className="block h-full rounded-lg border-2 border-gray-200 bg-white p-5 shadow-sm hover:border-blue-400"
                            >
                                <span className="block text-lg font-medium">
                                    {demo.name}
                                </span>
                                <span className="block text-gray-600">
                                    {demo.description}
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    )
}

export default Home
