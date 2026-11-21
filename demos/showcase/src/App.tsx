import { HashRouter, Navigate, Route, Routes } from "react-router-dom"
import { SiteShell } from "@/components/site/SiteShell"
import { Home } from "@/demos/Home"
import { PlaygroundDemo } from "@/demos/PlaygroundDemo"
import { DeclarativeDemo } from "@/demos/DeclarativeDemo"
import { CrossfaderDemo } from "@/demos/CrossfaderDemo"
import { StreamingDemo } from "@/demos/StreamingDemo"

function App() {
    return (
        <HashRouter>
            <SiteShell>
                <Routes>
                    <Route index element={<Home />} />
                    <Route path="playground" element={<PlaygroundDemo />} />
                    <Route path="declarative" element={<DeclarativeDemo />} />
                    <Route path="crossfader" element={<CrossfaderDemo />} />
                    <Route path="streaming" element={<StreamingDemo />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </SiteShell>
        </HashRouter>
    )
}

export default App
