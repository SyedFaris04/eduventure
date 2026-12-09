import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../components/ui'
import { supabase } from '../../services/supabase'

type Page = {
  book: string
  place: string
  writer_en: string
  writer_ms: string
  book_title_en: string
  book_title_ms: string
  page: number
  title_en: string
  title_ms: string
  text_en: string
  text_ms: string
  facts: { fact: string; source: string }[]
  licence: string
  status: 'review' | 'published'
}

const STATUS = { review: ['In review', 'bg-path/40'], published: ['Published', 'bg-grass/40'] } as const

async function call<T>(name: string, args: object): Promise<T> {
  const { data, error } = await supabase!.rpc(name, args)
  if (error) throw error
  return data as T
}

/**
 * Staff tool (English only, like the clue review): every page of the explorer's notebooks (decision #96) in English and
 * Malay, with the fact each source supports. Admins publish a page, or send a published one back to review to pull a
 * wrong fact; players see a page's words only while it is published. A book's title and writer go with its page 1.
 */
export function LoreReview({ isAdmin }: { isAdmin: boolean }) {
  const queryClient = useQueryClient()
  const key = ['admin', 'lore-pages']
  const pages = useQuery({ queryKey: key, queryFn: () => call<Page[]>('admin_lore_pages', {}) })
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function set(p: Page, status: Page['status']) {
    setBusy(true)
    setMessage(null)
    try {
      await call('admin_set_lore_page', { p_book: p.book, p_page: p.page, p_status: status })
      setMessage(`${p.book_title_en}, page ${p.page}: ${status === 'published' ? 'published' : 'back in review'}.`)
    } catch (e) {
      setMessage((e as Error).message)
    }
    await queryClient.invalidateQueries({ queryKey: key })
    setBusy(false)
  }

  return (
    <section aria-label="Lore pages" className="flex flex-col gap-3 rounded-2xl border-[3px] border-wood/40 bg-cream p-3 text-sm">
      <h2 className="text-lg font-bold text-wood-dark">Lore pages: the explorer's notebooks</h2>
      {pages.isError ? (
        <p role="alert">Couldn't load the pages.</p>
      ) : !pages.data ? (
        <p>Loading…</p>
      ) : (
        <>
          <p className="font-semibold">
            {pages.data.filter((p) => p.status === 'published').length} of {pages.data.length} pages published. Check every fact against its source before you publish.
          </p>
          {message && <p role="status" className="rounded-xl border-2 border-wood/40 bg-white p-2 font-semibold">{message}</p>}
          <ul className="flex flex-col gap-2">
            {pages.data.map((p) => (
              <li key={`${p.book}:${p.page}`} className="flex flex-col gap-1 rounded-xl border-2 border-wood/30 bg-white p-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex-1 font-bold">
                    {p.book_title_en} · Page {p.page}
                    {p.page === 1 && (
                      <span className="font-normal text-ink/70">
                        {' '}(with the book's title and writer: {p.book_title_en} / {p.book_title_ms}, {p.writer_en} / {p.writer_ms})
                      </span>
                    )}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${STATUS[p.status][1]}`}>{STATUS[p.status][0]}</span>
                  {isAdmin && (
                    <Button disabled={busy} variant={p.status === 'review' ? 'primary' : 'secondary'} onClick={() => void set(p, p.status === 'review' ? 'published' : 'review')}>
                      {p.status === 'review' ? 'Publish' : 'Back to review'}
                    </Button>
                  )}
                </div>
                <p className="rounded-lg border border-wood/20 p-1.5">
                  <b>{p.title_en}:</b> {p.text_en}
                </p>
                <p className="rounded-lg border border-wood/20 p-1.5 text-ink/80">
                  <b>{p.title_ms}:</b> {p.text_ms}
                </p>
                {p.facts.map((f) => (
                  <p key={f.source + f.fact} className="text-ink/70">
                    Fact: {f.fact} · Source: {f.source}
                  </p>
                ))}
                <p className="text-ink/60">Licence: {p.licence}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
