import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const state = vi.hoisted(() => ({ rpc: vi.fn() }))
vi.mock('../../services/supabase', () => ({ supabase: { rpc: state.rpc } }))
const { LoreReview } = await import('./LoreReview')

const page = (book: string, n: number, status = 'review') => ({
  book, place: book, writer_en: 'Dr Wani', writer_ms: 'Doktor Wani', book_title_en: "Dr Wani's Rainforest Notebook", book_title_ms: 'Buku Catatan Hutan Hujan Dr Wani',
  page: n, title_en: `Title ${n}`, title_ms: `Tajuk ${n}`, text_en: `English words ${n}`, text_ms: `Kata Melayu ${n}`,
  facts: [{ fact: `Fact ${n}`, source: `Source ${n}` }], licence: 'CC BY 4.0', status, reviewed_at: null,
})
const show = (isAdmin = true) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <LoreReview isAdmin={isAdmin} />
    </QueryClientProvider>,
  )
const serve = () =>
  state.rpc.mockImplementation(async (name: string) =>
    name === 'admin_lore_pages' ? { data: [page('science_island', 1, 'published'), page('science_island', 2)], error: null } : { data: null, error: null },
  )

describe('LoreReview', () => {
  afterEach(() => state.rpc.mockReset())

  it('lists every page with both languages, its facts and sources, and its status', async () => {
    serve()
    show()
    const items = await within(await screen.findByRole('region', { name: 'Lore pages' })).findAllByRole('listitem')
    expect(items).toHaveLength(2)
    const second = within(items[1])
    expect(second.getByText(/Dr Wani's Rainforest Notebook/)).toBeInTheDocument()
    expect(second.getByText(/Page 2/)).toBeInTheDocument()
    expect(second.getByText(/English words 2/)).toBeInTheDocument()
    expect(second.getByText(/Kata Melayu 2/)).toBeInTheDocument()
    expect(second.getByText(/Fact 2/)).toBeInTheDocument()
    expect(second.getByText(/Source 2/)).toBeInTheDocument()
    expect(second.getByText('In review')).toBeInTheDocument()
    expect(within(items[0]).getByText('Published')).toBeInTheDocument()
    expect(within(items[0]).getByText(/Doktor Wani/)).toBeInTheDocument() // page 1 carries the book's writer, in both languages
  })

  it('Publish publishes a page, and Back to review pulls a published one', async () => {
    serve()
    show()
    const items = await within(await screen.findByRole('region', { name: 'Lore pages' })).findAllByRole('listitem')
    fireEvent.click(within(items[1]).getByRole('button', { name: 'Publish' }))
    await waitFor(() => expect(state.rpc).toHaveBeenCalledWith('admin_set_lore_page', { p_book: 'science_island', p_page: 2, p_status: 'published' }))
    fireEvent.click(within(items[0]).getByRole('button', { name: 'Back to review' }))
    await waitFor(() => expect(state.rpc).toHaveBeenCalledWith('admin_set_lore_page', { p_book: 'science_island', p_page: 1, p_status: 'review' }))
  })

  it('an educator reads but has no buttons', async () => {
    serve()
    show(false)
    const items = await within(await screen.findByRole('region', { name: 'Lore pages' })).findAllByRole('listitem')
    expect(within(items[0]).queryByRole('button')).toBeNull()
    expect(within(items[1]).queryByRole('button')).toBeNull()
  })
})
