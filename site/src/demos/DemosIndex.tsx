import { DemoCards } from "./DemoCards"

export function DemosIndex() {
    return (
        <>
            <div className="mb-8 flex flex-col gap-3">
                <h1 className="text-3xl font-bold tracking-tight">Demos</h1>
                <p className="max-w-2xl text-muted-foreground">
                    Interactive examples built with react-use-audio-player. Each one is a small React
                    app you can read on GitHub.
                </p>
            </div>
            <DemoCards />
        </>
    )
}
