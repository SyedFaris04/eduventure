import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// The explorer's notebooks (Phase 7, decision #96), as a signed-in player sees them. Milestones, rewards and publishing
// are checked in tests/sql/lore-ok.sql, inside a transaction that is rolled back, so this test changes no live content.
const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY

type Page = { page: number; open: boolean; published: boolean; need: number; new: boolean; reward?: string; text?: string; title?: string }
type Book = { id: string; place: string; found: boolean; count?: number; title?: string; pages?: Page[] }
type Lore = { books: Book[] }
const stand = (book: string) => (JSON.parse(readFileSync(`content/lore/${book}.json`, 'utf8')) as { stand: { x: number; y: number } }).stand
const err = async (p: PromiseLike<{ error: { message: string } | null }>) => (await p).error?.message ?? null
async function call(c: SupabaseClient, fn: string, args: object = {}) {
  const { data, error } = await c.rpc(fn, args)
  if (error) throw new Error(error.message)
  return data as Lore
}
const book = (l: Lore, id: string) => l.books.find((b) => b.id === id)!

// One guest sign-in only: Supabase limits them per hour (decision #20).
describe.skipIf(!url || !key)("explorer's notebooks (live project)", () => {
  let me: SupabaseClient

  beforeAll(async () => {
    me = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })
    const { error } = await me.auth.signInAnonymously({ options: { data: { test: true } } })
    if (error) throw error
    await me.rpc('set_birth_year', { p_year: new Date().getFullYear() - 20 })
  })

  it('five books, none found yet, each telling only where it is', async () => {
    const lore = await call(me, 'my_lore', { p_lang: 'en' })
    expect(lore.books.map((b) => b.id)).toEqual(['greenhaven', 'science_island', 'mathematics_mountains', 'technology_city', 'language_kingdom'])
    for (const b of lore.books) expect(b).toEqual({ id: b.id, place: b.id, found: false })
  })

  it('a stand elsewhere has no book', async () => {
    const s = stand('greenhaven')
    expect(await err(me.rpc('find_lore_book', { p_place: 'greenhaven', p_x: s.x + 1, p_y: s.y, p_lang: 'en' }))).toMatch(/No book here/)
    expect(await err(me.rpc('find_lore_book', { p_place: 'science_island', p_x: s.x, p_y: s.y, p_lang: 'en' }))).toMatch(/No book here/)
  })

  it('the stand finds the book: page 1 opens, the rest wait for 5, 15, 30 and 50 different right answers', async () => {
    const s = stand('greenhaven')
    const gh = book(await call(me, 'find_lore_book', { p_place: 'greenhaven', p_x: s.x, p_y: s.y, p_lang: 'en' }), 'greenhaven')
    expect(gh).toMatchObject({ found: true, count: 0 })
    expect(gh.pages!.map((p) => [p.page, p.open, p.need])).toEqual([[1, true, 0], [2, false, 5], [3, false, 15], [4, false, 30], [5, false, 50]])
    expect(gh.pages![0].new).toBe(true)
    expect(gh.pages![2].reward).toBe('pet')
    expect(gh.pages![4].reward).toBe('keepsake')
  })

  it('a page is reported new once, and two loads at once agree', async () => {
    const [a, b] = await Promise.all([call(me, 'my_lore', { p_lang: 'en' }), call(me, 'my_lore', { p_lang: 'ms' })])
    for (const l of [a, b]) {
      expect(book(l, 'greenhaven').pages!.some((p) => p.new)).toBe(false)
      expect(book(l, 'greenhaven').pages!.filter((p) => p.open).map((p) => p.page)).toEqual([1])
    }
  })

  it('no page sends its words before it is open and published', async () => {
    for (const lang of ['en', 'ms']) {
      const lore = await call(me, 'my_lore', { p_lang: lang })
      for (const b of lore.books) {
        if (!b.found) {
          expect(Object.keys(b).sort()).toEqual(['found', 'id', 'place'])
          continue
        }
        for (const p of b.pages!) expect(Boolean(p.text || p.title), `${b.id} page ${p.page}`).toBe(p.open && p.published)
        expect(Boolean(b.title)).toBe(b.pages![0].published)
      }
    }
  })

  it('only admins read or publish pages', async () => {
    expect(await err(me.rpc('admin_lore_pages'))).toMatch(/Admins only/)
    expect(await err(me.rpc('admin_set_lore_page', { p_book: 'greenhaven', p_page: 1, p_status: 'published' }))).toMatch(/Admins only/)
  })

  it('the pet charms are rewards, never sold', async () => {
    expect(await err(me.rpc('buy_item', { p_item: 'pet_charm_greenhaven' }))).toMatch(/This item is a reward/)
  })
})
