import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { cn } from '@/lib/utils'

const API_BASE = import.meta.env.DEV ? '/api' : ''

type Usage = {
  files: {
    total: number
    succeeded: number
    partial: number
    failed: number
    in_progress: number
  }
  pages: { total: number; text: number; ocr: number; failed: number }
  chat: {
    calls: number
    input_tokens: number
    output_tokens: number
    total_tokens: number
    avg_seconds: number | null
  }
  recent_documents: {
    id: number
    original_name: string
    status: string
    created_at: string
  }[]
  recent_chats: {
    id: number
    model: string
    total_tokens: number
    finish_reason: string | null
    created_at: string
  }[]
}

const statusTone: Record<string, string> = {
  completed: 'text-signal',
  partial_completed: 'text-accent',
  failed: 'text-destructive',
  pending: 'text-fg-faint',
  processing: 'text-fg-muted',
}

const statusLabel: Record<string, string> = {
  completed: 'succeeded',
  partial_completed: 'partial',
  failed: 'failed',
  pending: 'queued',
  processing: 'reading',
}

function pct(part: number, whole: number) {
  return whole === 0 ? 0 : Math.round((part / whole) * 100)
}

function Figure({
  label,
  value,
  detail,
}: {
  label: string
  value: string
  detail?: string
}) {
  return (
    <div>
      <dt className="text-xs text-fg-faint">{label}</dt>
      <dd className="mt-1 font-mono text-2xl text-fg tabular-nums">{value}</dd>
      {detail ? <p className="mt-1 text-xs text-fg-muted">{detail}</p> : null}
    </div>
  )
}

function UsagePage() {
  const [data, setData] = useState<Usage | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const response = await fetch(`${API_BASE}/usage`)
        if (!response.ok) {
          if (!cancelled) setError(`Could not load usage (${response.status}).`)
          return
        }
        const body = await response.json()
        if (!cancelled) setData(body)
      } catch {
        if (!cancelled) setError('Could not load usage: server unreachable.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
      <header className="rise">
        <p className="font-mono text-xs tracking-wide text-fg-faint">usage</p>
        <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">
          What the archive has handled
        </h1>
        <p className="mt-3 max-w-[60ch] text-fg-muted">
          Every upload, every page read, and every answer drawn from it. Figures
          come straight from the database, not an estimate.
        </p>
      </header>

      {error ? (
        <p
          role="alert"
          className="mt-8 rounded-md border border-destructive/40 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </p>
      ) : null}

      {loading && !data && !error ? (
        <p className="mt-8 font-mono text-xs text-fg-faint">counting</p>
      ) : null}

      {data ? (
        <>
          <section
            aria-labelledby="files-title"
            className="rise-late mt-10 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]"
          >
            <div className="rounded-lg border border-line bg-surface/80 p-6">
              <div className="flex items-baseline justify-between gap-4">
                <h2 id="files-title" className="text-base font-medium">
                  Files
                </h2>
                <p className="font-mono text-xs text-fg-faint">
                  {data.files.total} total
                </p>
              </div>

              <dl className="mt-5 grid grid-cols-3 gap-4">
                <Figure
                  label="Succeeded"
                  value={String(data.files.succeeded)}
                  detail={`${pct(data.files.succeeded, data.files.total)}% of uploads`}
                />
                <Figure
                  label="Failed"
                  value={String(data.files.failed)}
                  detail={`${pct(data.files.failed, data.files.total)}% of uploads`}
                />
                <Figure
                  label="In progress"
                  value={String(data.files.in_progress)}
                  detail={
                    data.files.partial > 0
                      ? `${data.files.partial} partial`
                      : 'queued or reading'
                  }
                />
              </dl>

              <div
                className="mt-6 flex h-2 overflow-hidden rounded-full bg-bg-sunk"
                role="img"
                aria-label={`${data.files.succeeded} succeeded, ${data.files.partial} partial, ${data.files.failed} failed, ${data.files.in_progress} in progress`}
              >
                <span
                  className="bg-signal"
                  style={{ width: `${pct(data.files.succeeded, data.files.total)}%` }}
                />
                <span
                  className="bg-accent"
                  style={{ width: `${pct(data.files.partial, data.files.total)}%` }}
                />
                <span
                  className="bg-destructive"
                  style={{ width: `${pct(data.files.failed, data.files.total)}%` }}
                />
                <span
                  className="bg-line-strong"
                  style={{ width: `${pct(data.files.in_progress, data.files.total)}%` }}
                />
              </div>
              <ul className="mt-3 flex flex-wrap gap-4 font-mono text-[11px] text-fg-faint">
                <li className="flex items-center gap-1.5">
                  <span className="size-2 rounded-[2px] bg-signal" /> succeeded
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="size-2 rounded-[2px] bg-accent" /> partial
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="size-2 rounded-[2px] bg-destructive" /> failed
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="size-2 rounded-[2px] bg-line-strong" /> in progress
                </li>
              </ul>
            </div>

            <div className="rounded-lg border border-line bg-surface/80 p-6">
              <h2 className="text-base font-medium">Pages read</h2>
              <dl className="mt-5 grid grid-cols-3 gap-4">
                <Figure label="Pages" value={String(data.pages.total)} />
                <Figure label="Text layer" value={String(data.pages.text)} />
                <Figure label="OCR" value={String(data.pages.ocr)} />
              </dl>
              <p className="mt-5 text-sm text-fg-muted">
                {data.pages.failed > 0
                  ? `${data.pages.failed} page${data.pages.failed === 1 ? '' : 's'} could not be read.`
                  : 'Every page was read successfully.'}
              </p>
            </div>
          </section>

          <section
            aria-labelledby="chat-title"
            className="mt-6 rounded-lg border border-line bg-surface/80 p-6"
          >
            <h2 id="chat-title" className="text-base font-medium">
              Answers and tokens
            </h2>
            <dl className="mt-5 grid grid-cols-2 gap-6 sm:grid-cols-4">
              <Figure label="Questions" value={String(data.chat.calls)} />
              <Figure label="Input tokens" value={data.chat.input_tokens.toLocaleString()} />
              <Figure label="Output tokens" value={data.chat.output_tokens.toLocaleString()} />
              <Figure
                label="Avg response"
                value={
                  data.chat.avg_seconds === null
                    ? '—'
                    : `${data.chat.avg_seconds.toFixed(2)}s`
                }
              />
            </dl>
          </section>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="rounded-lg border border-line bg-surface/60 p-6">
              <h2 className="text-base font-medium">Recent uploads</h2>
              {data.recent_documents.length === 0 ? (
                <p className="mt-4 text-sm text-fg-muted">
                  No documents yet. Upload one from the chat page.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-line/60">
                  {data.recent_documents.map((doc) => (
                    <li key={doc.id}>
                      <Link
                        to={`/document/${doc.id}`}
                        className="flex items-center justify-between gap-4 rounded-[4px] py-2.5 transition-colors hover:text-fg"
                      >
                        <span className="truncate text-sm text-fg" title={doc.original_name}>
                          {doc.original_name}
                        </span>
                        <span
                          className={cn(
                            'shrink-0 font-mono text-xs',
                            statusTone[doc.status] ?? 'text-fg-muted',
                          )}
                        >
                          {statusLabel[doc.status] ?? doc.status}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-lg border border-line bg-surface/60 p-6">
              <h2 className="text-base font-medium">Recent answers</h2>
              {data.recent_chats.length === 0 ? (
                <p className="mt-4 text-sm text-fg-muted">
                  No questions yet. Ask something from the chat page.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-line/60">
                  {data.recent_chats.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-center justify-between gap-4 py-2.5"
                    >
                      <span className="truncate font-mono text-xs text-fg-muted">
                        {entry.model}
                      </span>
                      <span className="shrink-0 font-mono text-xs text-fg tabular-nums">
                        {entry.total_tokens.toLocaleString()} tok
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  )
}

export default UsagePage
