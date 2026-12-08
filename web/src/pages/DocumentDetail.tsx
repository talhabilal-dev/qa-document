import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { cn } from '@/lib/utils'
import {
  formatBytes,
  formatDate,
  statusLabel,
  statusTone,
} from '@/pages/Documents'

const API_BASE = import.meta.env.DEV ? '/api' : ''

type PageDetail = {
  id: number
  page_number: number
  status: string
  text_type: string
  char_count: number
  preview: string
  error: string | null
  embedded: boolean
  created_at: string
  updated_at: string
}

type Detail = {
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
  mime_type: string
  extension: string
  hash: string
  pages: PageDetail[]
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-fg-faint">{label}</dt>
      <dd className="mt-1 truncate font-mono text-xs text-fg" title={value}>
        {value}
      </dd>
    </div>
  )
}

function DocumentDetailPage() {
  const { id } = useParams()
  const [detail, setDetail] = useState<Detail | null>(null)
  const [error, setError] = useState('')
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const response = await fetch(`${API_BASE}/documents/${id}`)
        if (response.status === 404) {
          if (!cancelled) setMissing(true)
          return
        }
        if (!response.ok) {
          if (!cancelled) setError(`Could not load document (${response.status}).`)
          return
        }
        const body = await response.json()
        if (!cancelled) setDetail(body)
      } catch {
        if (!cancelled) setError('Could not load document: server unreachable.')
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [id])

  if (missing) {
    return (
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8">
        <p className="font-mono text-xs text-fg-faint">not found</p>
        <h1 className="mt-3 text-2xl font-semibold">No document with that id</h1>
        <Link
          to="/documents-view"
          className="mt-6 inline-block text-sm text-accent underline-offset-4 hover:underline"
        >
          Back to documents
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
      <Link
        to="/documents-view"
        className="font-mono text-xs text-fg-faint underline-offset-4 hover:text-fg-muted hover:underline"
      >
        ← all documents
      </Link>

      {error ? (
        <p
          role="alert"
          className="mt-8 rounded-md border border-destructive/40 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </p>
      ) : null}

      {detail === null && !error ? (
        <p className="mt-10 font-mono text-xs text-fg-faint">opening the file</p>
      ) : null}

      {detail ? (
        <>
          <header className="rise mt-6">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold break-words sm:text-3xl">
                {detail.original_name}
              </h1>
              <span
                className={cn(
                  'rounded-[4px] border border-line px-2 py-0.5 font-mono text-[11px]',
                  statusTone[detail.status] ?? 'text-fg-muted',
                )}
              >
                {statusLabel[detail.status] ?? detail.status}
              </span>
            </div>
            <p className="mt-2 font-mono text-xs text-fg-faint">
              {detail.assigned_name} · {detail.extension.toUpperCase()} ·{' '}
              {formatBytes(detail.size_bytes)}
            </p>
          </header>

          <section className="rise-late mt-8 rounded-lg border border-line bg-surface/80 p-6">
            <dl className="grid grid-cols-2 gap-5 sm:grid-cols-4">
              <div>
                <dt className="text-xs text-fg-faint">Pages</dt>
                <dd className="mt-1 font-mono text-2xl text-fg tabular-nums">
                  {detail.page_count}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-fg-faint">Read</dt>
                <dd className="mt-1 font-mono text-2xl text-signal tabular-nums">
                  {detail.completed_pages}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-fg-faint">Failed</dt>
                <dd className="mt-1 font-mono text-2xl text-destructive tabular-nums">
                  {detail.failed_pages}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-fg-faint">Embedded</dt>
                <dd className="mt-1 font-mono text-2xl text-fg tabular-nums">
                  {detail.embedded_pages}
                </dd>
              </div>
            </dl>

            <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-line/60 pt-5 sm:grid-cols-2">
              <Meta label="MIME type" value={detail.mime_type} />
              <Meta label="SHA-256" value={detail.hash} />
              <Meta label="Uploaded" value={formatDate(detail.created_at)} />
              <Meta label="Last change" value={formatDate(detail.updated_at)} />
            </dl>
          </section>

          <section aria-labelledby="pages-title" className="mt-8">
            <h2 id="pages-title" className="text-base font-medium">
              Pages
            </h2>
            {detail.pages.length === 0 ? (
              <p className="mt-4 rounded-lg border border-line bg-surface/70 px-5 py-4 text-sm text-fg-muted">
                No pages recorded yet. Processing may still be queued, or the
                file could not be opened.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-line/60 overflow-hidden rounded-lg border border-line">
                {detail.pages.map((page) => (
                  <li key={page.id} className="bg-surface/60 px-5 py-4">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="font-mono text-sm text-fg">
                        p{page.page_number}
                      </span>
                      <span
                        className={cn(
                          'font-mono text-[11px]',
                          statusTone[page.status] ?? 'text-fg-muted',
                        )}
                      >
                        {statusLabel[page.status] ?? page.status}
                      </span>
                      <span className="rounded-[4px] border border-line px-1.5 py-0.5 font-mono text-[10px] text-fg-faint">
                        {page.text_type}
                      </span>
                      <span className="font-mono text-[11px] text-fg-faint">
                        {page.char_count.toLocaleString()} chars
                      </span>
                      <span
                        className={cn(
                          'ms-auto font-mono text-[11px]',
                          page.embedded ? 'text-signal' : 'text-fg-faint',
                        )}
                      >
                        {page.embedded ? 'embedded' : 'no vector'}
                      </span>
                    </div>

                    {page.error ? (
                      <p className="mt-2 rounded-[4px] border border-destructive/30 px-3 py-2 font-mono text-[11px] break-words text-destructive">
                        {page.error}
                      </p>
                    ) : null}

                    {page.preview ? (
                      <details className="mt-2 group">
                        <summary className="cursor-pointer font-mono text-[11px] text-fg-faint hover:text-fg-muted">
                          show text
                        </summary>
                        <pre className="mt-2 max-h-64 overflow-auto rounded-[4px] bg-bg-sunk p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-fg-muted">
                          {page.preview}
                        </pre>
                      </details>
                    ) : page.status !== 'failed' ? (
                      <p className="mt-2 font-mono text-[11px] text-fg-faint">
                        no text extracted
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : null}
    </div>
  )
}

export default DocumentDetailPage
