import { BrowserRouter, Route, Routes } from 'react-router'
import NavBar from '@/components/NavBar'
import Chat from '@/pages/Chat'
import DocumentDetailPage from '@/pages/DocumentDetail'
import Documents from '@/pages/Documents'
import Home from '@/pages/Home'
import UsagePage from '@/pages/Usage'

function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-svh flex-col">
        <NavBar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/chat" element={<Chat />} />
            <Route path="/documents-view" element={<Documents />} />
            <Route path="/document/:id" element={<DocumentDetailPage />} />
            <Route path="/usage-report" element={<UsagePage />} />
          </Routes>
        </main>
        <footer className="border-t border-line/70">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-5 py-6 text-xs text-fg-faint sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p>Depth Seminar reads only the documents you give it.</p>
            <p className="font-mono">pgvector · gpt-oss-120b · FastAPI</p>
          </div>
        </footer>
      </div>
    </BrowserRouter>
  )
}

export default App
