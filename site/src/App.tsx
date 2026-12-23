import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { SiteShell } from "@/components/site/SiteShell"
import { ScrollManager } from "@/components/site/ScrollManager"
import { Home } from "@/demos/Home"
import { DemosIndex } from "@/demos/DemosIndex"
import { PlaygroundDemo } from "@/demos/PlaygroundDemo"
import { DeclarativeDemo } from "@/demos/DeclarativeDemo"
import { CrossfaderDemo } from "@/demos/CrossfaderDemo"
import { StreamingDemo } from "@/demos/StreamingDemo"
import { DocsPage } from "@/docs/DocsPage"

function App() {
    return (
        <BrowserRouter basename={import.meta.env.BASE_URL}>
            <ScrollManager />
            <SiteShell>
                <Routes>
                    <Route index element={<Home />} />
                    <Route path="docs" element={<Navigate to="/docs/introduction" replace />} />
                    <Route path="docs/:slug" element={<DocsPage />} />
                    <Route path="demos" element={<DemosIndex />} />
                    <Route path="demos/playground" element={<PlaygroundDemo />} />
                    <Route path="demos/declarative" element={<DeclarativeDemo />} />
                    <Route path="demos/crossfader" element={<CrossfaderDemo />} />
                    <Route path="demos/streaming" element={<StreamingDemo />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </SiteShell>
        </BrowserRouter>
    )
}

export default App
