import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'

type Message = {
  role: 'user' | 'assistant'
  text: string
}

const API_BASE = import.meta.env.DEV ? '/api' : ''

async function parseJson(response: Response) {
  try {
    return await response.json()
  } catch {
    return {}
  }
}

function Chat() {
  const [file, setFile] = useState<File | null>(null)
  const [uploadState, setUploadState] = useState<'idle' | 'busy'>('idle')
  const [uploadStatus, setUploadStatus] = useState<{
    tone: 'ok' | 'error'
    text: string
  } | null>(null)
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [asking, setAsking] = useState(false)
  const logEnd = useRef<HTMLDivElement>(null)

  function scrollToEnd() {
    requestAnimationFrame(() => {
      logEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    })
  }

  async function upload() {
    if (!file) return
    setUploadState('busy')
    setUploadStatus(null)
    const body = new FormData()
    body.append('file', file)
    let response: Response
    try {
      response = await fetch(`${API_BASE}/documents`, {
        method: 'POST',
        body,
      })
    } catch {
      setUploadState('idle')
      setUploadStatus({ tone: 'error', text: 'Upload failed: server unreachable.' })
      return
    }
    const data = await parseJson(response)
    setUploadState('idle')
    setUploadStatus(
      response.ok
        ? {
            tone: 'ok',
            text: `${data.original_name} received. Status: ${data.status}.`,
          }
        : {
            tone: 'error',
            text: `Upload failed: ${data.error ?? data.detail ?? response.statusText}`,
          },
    )
  }

  async function ask(event: React.FormEvent) {
    event.preventDefault()
    const current = question.trim()
    if (!current || asking) return
    setMessages((prev) => [...prev, { role: 'user', text: current }])
    setQuestion('')
    setAsking(true)
    scrollToEnd()
    let response: Response
    try {
      response = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: current }),
      })
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Could not answer: server unreachable.' },
      ])
      setAsking(false)
      return
    }
    const data = await parseJson(response)
    setMessages((prev) => [
      ...prev,
      {
        role: 'assistant',
        text: response.ok
          ? data.answer
          : `Could not answer: ${data.error ?? data.detail ?? response.statusText}`,
      },
    ])
    setAsking(false)
    scrollToEnd()
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 px-5 py-10 sm:px-8 lg:grid-cols-[320px_1fr] lg:items-start">
      <aside className="rise rounded-lg border border-line bg-surface/80 p-5 lg:sticky lg:top-24">
        <h1 className="text-lg font-semibold">Ask the archive</h1>
        <p className="mt-1 text-sm text-fg-muted">
          Add documents here, then ask. Pages are embedded per page, so answers
          point back to real content.
        </p>

        <label
          htmlFor="document"
          className="mt-6 block text-xs font-medium text-fg-muted"
        >
          Document
        </label>
        <input
          id="document"
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.webp"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          className="mt-2 block w-full cursor-pointer rounded-md border border-line bg-bg-sunk text-sm text-fg-muted file:me-3 file:cursor-pointer file:border-0 file:bg-surface-raised file:px-3 file:py-2 file:text-sm file:text-fg hover:border-line-strong"
        />
        <p className="mt-2 text-xs text-fg-faint">
          PDF, PNG, JPG or WEBP, under 10MB.
        </p>

        <Button
          onClick={upload}
          disabled={!file || uploadState === 'busy'}
          className="mt-4 w-full"
        >
          {uploadState === 'busy' ? 'Uploading' : 'Upload document'}
        </Button>

        <div aria-live="polite" className="min-h-6">
          {uploadStatus ? (
            <p
              className={cn(
                'mt-3 text-xs leading-relaxed',
                uploadStatus.tone === 'ok' ? 'text-fg-muted' : 'text-destructive',
              )}
            >
              {uploadStatus.text}
            </p>
          ) : null}
        </div>

        <dl className="mt-6 space-y-2 border-t border-line/70 pt-4 font-mono text-[11px] text-fg-faint">
          <div className="flex justify-between gap-3">
            <dt>retrieval</dt>
            <dd className="text-fg-muted">cosine, top 5</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>scope</dt>
            <dd className="text-fg-muted">your pages only</dd>
          </div>
        </dl>
      </aside>

      <section
        aria-label="Conversation"
        className="rise-late flex min-h-[560px] flex-col rounded-lg border border-line bg-surface/60"
      >
        <ScrollArea className="flex-1">
          <div className="flex flex-col gap-3 p-5 sm:p-6">
            {messages.length === 0 ? (
              <div className="flex min-h-72 flex-col justify-center">
                <p className="font-mono text-xs text-fg-faint">no questions yet</p>
                <p className="mt-2 max-w-[46ch] text-sm text-fg-muted">
                  Try asking for a specific figure, a date, or a name that lives
                  in one of your documents. Ask something outside them and the
                  archive will say it does not know.
                </p>
              </div>
            ) : (
              messages.map((message, index) => (
                <div
                  key={index}
                  className={cn(
                    'max-w-[85%] px-3.5 py-2.5 text-sm leading-relaxed',
                    message.role === 'user'
                      ? 'self-end rounded-lg rounded-br-sm bg-accent text-accent-ink'
                      : 'self-start rounded-lg rounded-bl-sm border border-line bg-bg-sunk text-fg',
                  )}
                >
                  {message.text}
                </div>
              ))
            )}
            {asking ? (
              <div className="self-start rounded-lg rounded-bl-sm border border-line bg-bg-sunk px-3.5 py-2.5 text-sm text-fg-faint">
                Reading the pages
              </div>
            ) : null}
            <div ref={logEnd} />
          </div>
        </ScrollArea>

        <form
          onSubmit={ask}
          className="flex gap-2 border-t border-line/70 p-4 sm:p-5"
        >
          <label htmlFor="question" className="sr-only">
            Your question
          </label>
          <Input
            id="question"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask a question about your documents"
            className="h-11 bg-bg-sunk"
            autoComplete="off"
          />
          <Button type="submit" disabled={asking || !question.trim()} className="h-11 px-5">
            {asking ? 'Reading' : 'Ask'}
          </Button>
        </form>
      </section>
    </div>
  )
}

export default Chat
