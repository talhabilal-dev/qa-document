import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { cn } from '@/lib/utils'

const API_BASE = import.meta.env.DEV ? '/api' : ''

type Summary = {
  id: number
  original_name: string
  assigned_name: string
  status: string
  size_bytes: number
  page_count: number
  completed_pages: number
  failed_pages: number
  embedded_pages: number
  created_at: string
  updated_at: string
}

export const statusTone: Record<string, string> = {
  completed: 'text-signal',
  partial_completed: 'text-accent',
  failed: 'text-destructive',
  pending: 'text-fg-faint',
  processing: 'text-fg-muted',
}

export const statusLabel: Record<string, string> = {
  completed: 'succeeded',
  partial_completed: 'partial',
  failed: 'failed',
  pending: 'queued',
  processing: 'reading',
}

function formatBytes(bytes: number) {
  if (bytes === 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatDate(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function Documents() {
  const [documents, setDocuments] = useState<Summary[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const response = await fetch(`${API_BASE}/documents`)
        if (!response.ok) {
          if (!cancelled) setError(`Could not load documents (${response.status}).`)
          return
        }
        const body = await response.json()
        if (!cancelled) setDocuments(body)
      } catch {
        if (!cancelled) setError('Could not load documents: server unreachable.')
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
        <p className="font-mono text-xs tracking-wide text-fg-faint">documents</p>
        <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">
          Every file in the archive
        </h1>
        <p className="mt-3 max-w-[60ch] text-fg-muted">
          Open a file to see how it was parsed and what each of its pages
          returned.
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

      {documents === null && !error ? (
        <p className="mt-8 font-mono text-xs text-fg-faint">reading the shelf</p>
      ) : null}

      {documents && documents.length === 0 ? (
        <div className="mt-8 rounded-lg border border-line bg-surface/70 p-6">
          <p className="text-sm text-fg-muted">
            Nothing here yet. Upload a document from{' '}
            <Link to="/chat" className="text-accent underline-offset-4 hover:underline">
              Ask the archive
            </Link>
            .
          </p>
        </div>
      ) : null}

      {documents && documents.length > 0 ? (
        <ul className="rise-late mt-8 divide-y divide-line/60 overflow-hidden rounded-lg border border-line">
          {documents.map((document) => (
            <li key={document.id}>
              <Link
                to={`/document/${document.id}`}
                className="flex flex-col gap-2 bg-surface/70 px-5 py-4 transition-colors hover:bg-surface-raised sm:flex-row sm:items-center sm:gap-6"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-fg">
                    {document.original_name}
                  </span>
                  <span className="mt-0.5 block truncate font-mono text-[11px] text-fg-faint">
                    {document.assigned_name} · {formatBytes(document.size_bytes)}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-5 font-mono text-[11px] text-fg-faint">
                  <span>{document.page_count} pages</span>
                  <span className="text-signal">{document.completed_pages} ok</span>
                  <span className="text-destructive">{document.failed_pages} failed</span>
                  <span className="text-fg-muted">{document.embedded_pages} embedded</span>
                  <span
                    className={cn(
                      'min-w-16 text-right',
                      statusTone[document.status] ?? 'text-fg-muted',
                    )}
                  >
                    {statusLabel[document.status] ?? document.status}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

export { formatBytes, formatDate }
export default Documents
