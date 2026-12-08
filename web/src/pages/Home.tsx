import { Link } from 'react-router'
import Lamp from '@/components/Lamp'
import { Button } from '@/components/ui/button'

const steps = [
  {
    n: '01',
    title: 'Drop the file',
    body: 'PDF, PNG, JPG or WEBP. The binary is hashed and stored so an identical upload is rejected before it reaches the queue.',
  },
  {
    n: '02',
    title: 'Text is lifted',
    body: 'Each page is parsed. If a page has no text layer, the page image goes through OCR instead, and the source is recorded as ocr or simple.',
  },
  {
    n: '03',
    title: 'Pages are placed in the field',
    body: 'Every page becomes a 1536-dimension vector in Postgres with pgvector. Nearby pages answer nearby questions.',
  },
]

function Home() {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
      <section className="grid items-center gap-10 py-16 sm:py-24 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
        <div className="rise">
          <p className="font-mono text-xs tracking-wide text-fg-faint">
            document question answering
          </p>
          <h1 className="mt-4 text-4xl leading-[1.08] font-semibold sm:text-5xl">
            Read the room, not the whole shelf.
          </h1>
          <p className="mt-5 max-w-[58ch] text-base leading-relaxed text-fg-muted sm:text-lg">
            Depth Seminar turns a pile of documents into one surface you can ask
            questions against. Upload a file and it is parsed, OCR'd where
            needed, embedded per page, and retrieved by meaning. Answers are
            drawn only from what you gave it, and it says so when the answer is
            not there.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link to="/chat">Ask the archive</Link>
            </Button>
            <a
              href="#how"
              className="rounded-md px-3 py-2 text-sm text-fg-muted transition-colors hover:text-fg"
            >
              How it reads a page
            </a>
          </div>
          <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-line/70 pt-6">
            <div>
              <dt className="text-xs text-fg-faint">Retrieval</dt>
              <dd className="mt-1 font-mono text-sm whitespace-nowrap text-fg">
                cosine, top 5
              </dd>
            </div>
            <div>
              <dt className="text-xs text-fg-faint">Embeddings</dt>
              <dd className="mt-1 font-mono text-sm text-fg">1536d</dd>
            </div>
            <div>
              <dt className="text-xs text-fg-faint">Answers</dt>
              <dd className="mt-1 font-mono text-sm text-fg">grounded</dd>
            </div>
          </dl>
        </div>

        <div className="rise-late relative">
          <div className="relative overflow-hidden rounded-lg border border-line bg-bg-sunk p-6 sm:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 -top-24 h-64 glow-lamp opacity-80"
            />
            <div className="relative">
              <Lamp />
            </div>
          </div>
        </div>
      </section>

      <section
        id="how"
        aria-labelledby="how-title"
        className="border-t border-line/70 py-14 sm:py-20"
      >
        <div className="max-w-[62ch]">
          <h2 id="how-title" className="text-2xl font-semibold sm:text-3xl">
            Three passes from file to answer
          </h2>
          <p className="mt-3 text-fg-muted">
            Nothing is summarised away. The pipeline keeps the page as the unit,
            so a retrieval result points at a real page rather than a vague blob
            of text.
          </p>
        </div>

        <ol className="mt-10 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3">
          {steps.map((step) => (
            <li key={step.n} className="bg-surface p-6">
              <span className="font-mono text-xs text-accent">{step.n}</span>
              <h3 className="mt-3 text-base font-medium text-fg">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-fg-muted">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="honest-title"
        className="grid gap-8 border-t border-line/70 py-14 sm:py-20 lg:grid-cols-[0.9fr_1.1fr]"
      >
        <div>
          <h2 id="honest-title" className="text-2xl font-semibold sm:text-3xl">
            It knows when to stay quiet
          </h2>
          <p className="mt-3 max-w-[52ch] text-fg-muted">
            The assistant is fenced to the retrieved pages. If the documents do
            not contain the answer, it replies that it does not know instead of
            inventing one.
          </p>
        </div>
        <figure className="rounded-lg border border-line bg-surface/80 p-6">
          <figcaption className="font-mono text-xs text-fg-faint">
            example exchange
          </figcaption>
          <p className="mt-4 rounded-md bg-surface-raised px-3 py-2 text-sm text-fg">
            What was the attendance number for section A?
          </p>
          <p className="mt-2 rounded-md border border-line px-3 py-2 text-sm text-fg-muted">
            Section A recorded 41 present of 44 enrolled on 17 November.
          </p>
          <p className="mt-4 rounded-md bg-surface-raised px-3 py-2 text-sm text-fg">
            Who approved the budget for the new lab?
          </p>
          <p className="mt-2 rounded-md border border-line px-3 py-2 text-sm text-fg-muted">
            I don't know.
          </p>
        </figure>
      </section>
    </div>
  )
}

export default Home
