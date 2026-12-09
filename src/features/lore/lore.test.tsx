import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import i18n from 'i18next'
import { initI18n } from '../../i18n'
import type { LoreBook, LorePage, LoreState } from './loreApi'

vi.mock('../authentication/useSession', () => ({ useSession: () => ({ session: { user: { id: 'u' } } }) }))
const api = vi.hoisted(() => ({ state: null as unknown as LoreState, rpc: vi.fn() }))
vi.mock('../../services/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: { rpc: (fn: string, args?: object) => api.rpc(fn, args) },
}))

const { LoreTab } = await import('./LoreTab')
const { LoreStandPanel } = await import('./LoreStandPanel')
const { LoreToast, LoreWatcher, useLoreToast } = await import('./LoreToast')
const { useGame } = await import('../../game/store')
const { usePlace } = await import('../../game/placeStore')
const { useAchievementStore } = await import('../journal/AchievementToast')

const page = (p: Partial<LorePage> & { page: number }): LorePage => ({ open: false, published: false, need: [0, 0, 5, 15, 30, 50][p.page], new: false, ...p })
const found = (id: string, pages: LorePage[], extra: Partial<LoreBook> = {}): LoreBook =>
  ({ id, place: id, found: true, count: 12, pet_item: `pet_charm_${id === 'science_island' ? 'science' : 'greenhaven'}`, keepsake: 'keepsake_science', pages, ...extra }) as LoreBook
const unfound = (id: string): LoreBook => ({ id, place: id, found: false }) as LoreBook
const science = (over: Partial<LorePage>[] = []) =>
  found(
    'science_island',
    [
      page({ page: 1, open: true, published: true, title: 'Day one in the rainforest', text: 'I set up my tent at Kem Sains today.', sources: ['WWF, "Heart of Borneo"'] }),
      page({ page: 2, open: true }),
      page({ page: 3, reward: 'pet' }),
      page({ page: 4 }),
      page({ page: 5, reward: 'keepsake' }),
    ].map((p, i) => ({ ...p, ...over[i] })),
    { title: "Dr Wani's Rainforest Notebook", writer: 'Dr Wani' },
  )
const state = (books: LoreBook[] = [found('greenhaven', [page({ page: 1, open: true }), page({ page: 2 }), page({ page: 3, reward: 'pet' }), page({ page: 4 }), page({ page: 5, reward: 'keepsake' })], { count: 3 }), science(), unfound('mathematics_mountains'), unfound('technology_city'), unfound('language_kingdom')]): LoreState => ({ books })

const wrap = (ui: React.ReactNode) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>)

describe("the explorer's notebooks", () => {
  beforeAll(async () => {
    await initI18n()
  })
  beforeEach(() => {
    api.state = state()
    api.rpc.mockImplementation(async (fn: string) => (fn === 'my_lore' || fn === 'find_lore_book' ? { data: api.state, error: null } : { data: null, error: null }))
    useGame.setState({ lore: null })
    usePlace.setState({ place: 'science_island', visiting: null })
    useLoreToast.setState({ uid: 'u', queue: [], seen: new Set() })
  })
  afterEach(async () => {
    cleanup()
    await i18n.changeLanguage('en')
  })

  it('the Lore tab lists five notebooks: found ones with their pages, the rest only by island', async () => {
    wrap(<LoreTab uid="u" />)
    expect(await screen.findByRole('button', { name: /Dr Wani's Rainforest Notebook.*2 of 5 pages/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Greenhaven Kampung notebook.*1 of 5 pages/ })).toBeTruthy()
    expect(screen.getByText('Somewhere on Mathematics Mountains')).toBeTruthy()
    expect(screen.getAllByText(/^Somewhere on/)).toHaveLength(3)
  })

  it('the reader shows a published page, a page still being written, and how far a locked page is', async () => {
    wrap(<LoreTab uid="u" />)
    fireEvent.click(await screen.findByRole('button', { name: /Dr Wani's Rainforest Notebook/ }))
    expect(screen.getByRole('heading', { name: 'Day one in the rainforest' })).toBeTruthy()
    expect(screen.getByText('I set up my tent at Kem Sains today.')).toBeTruthy()
    expect(screen.getByText(/Heart of Borneo/)).toBeTruthy()
    expect(screen.getByText('Page 1 of 5')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(screen.getByText('This page is still being written.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(screen.getByText('Answer 15 different science questions right to read on (12 so far)')).toBeTruthy()
    expect(screen.getByText(/Magnifier pendant/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Previous page' }))
    expect(screen.getByText('Page 2 of 5')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'All notebooks' }))
    fireEvent.click(screen.getByRole('button', { name: /Greenhaven Kampung notebook/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(screen.getByText('Answer 5 different questions right to read on (3 so far)')).toBeTruthy()
  })

  it('a published reward page leaves out the reward line (it was given), so the whole page fits a phone', async () => {
    api.state = state([unfound('greenhaven'), science([{}, {}, { open: true, published: true, title: 'The night walker', text: 'At night my torch found a tapir.', sources: ['Smithsonian'] }, {}, {}]), unfound('mathematics_mountains'), unfound('technology_city'), unfound('language_kingdom')])
    wrap(<LoreTab uid="u" />)
    fireEvent.click(await screen.findByRole('button', { name: /Dr Wani's Rainforest Notebook/ }))
    for (let i = 0; i < 2; i++) fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(screen.getByText('At night my torch found a tapir.')).toBeTruthy()
    expect(screen.queryByText(/For your pet/)).toBeNull()
    for (let i = 0; i < 2; i++) fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(screen.getByText(/For your museum/)).toBeTruthy()
  })

  it("a page's English words read left to right in an Arabic layout", async () => {
    await i18n.changeLanguage('ar')
    wrap(<LoreTab uid="u" />)
    const books = await screen.findAllByRole('button', { name: /5/ })
    fireEvent.click(books[1])
    const text = screen.getByText('I set up my tent at Kem Sains today.')
    expect(text.getAttribute('dir')).toBe('auto')
  })

  it('a page sent back to review shows as still being written on the next load', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const view = render(<QueryClientProvider client={client}><MemoryRouter><LoreTab uid="u" /></MemoryRouter></QueryClientProvider>)
    fireEvent.click(await screen.findByRole('button', { name: /Dr Wani's Rainforest Notebook/ }))
    expect(screen.getByText('I set up my tent at Kem Sains today.')).toBeTruthy()
    api.state = state([unfound('greenhaven'), science([{ published: false, title: undefined, text: undefined, sources: undefined }]), unfound('mathematics_mountains'), unfound('technology_city'), unfound('language_kingdom')])
    await act(() => client.invalidateQueries({ queryKey: ['lore'] }))
    await waitFor(() => expect(screen.getByText('This page is still being written.')).toBeTruthy())
    expect(screen.queryByText('I set up my tent at Kem Sains today.')).toBeNull()
    view.unmount()
  })

  it('the reading stand finds the book where the player stands and opens it', async () => {
    useGame.setState({ lore: { x: 27, y: 6 } })
    wrap(<LoreStandPanel />)
    expect(await screen.findByRole('dialog', { name: "Dr Wani's Rainforest Notebook" })).toBeTruthy()
    expect(api.rpc).toHaveBeenCalledWith('find_lore_book', { p_place: 'science_island', p_x: 27, p_y: 6, p_lang: 'en' })
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(useGame.getState().lore).toBeNull()
  })

  it("a stand the server doesn't know says so", async () => {
    api.rpc.mockImplementation(async () => ({ data: null, error: { message: 'No book here' } }))
    useGame.setState({ lore: { x: 1, y: 1 } })
    wrap(<LoreStandPanel />)
    expect(await screen.findByText("There's no notebook here.")).toBeTruthy()
  })

  it('the notice waits while a notebook is open or an achievement card is showing', async () => {
    useLoreToast.setState({ queue: [{ keys: ['science_island:3'], pages: 1, books: [{ id: 'science_island', title: "Dr Wani's Rainforest Notebook" }], pets: ['pet_charm_science'], keepsakes: [] }], seen: new Set() })
    useGame.setState({ lore: { x: 27, y: 6 } })
    useAchievementStore.setState({ queue: [] })
    render(<LoreToast />)
    expect(screen.queryByRole('status')).toBeNull()
    act(() => {
      useGame.setState({ lore: null })
      useAchievementStore.setState({ queue: ['notebook_science'] })
    })
    expect(screen.queryByRole('status')).toBeNull()
    act(() => useAchievementStore.setState({ queue: [] }))
    expect(within(await screen.findByRole('status')).getByText('Magnifier pendant for your pet!')).toBeTruthy()
    expect(useLoreToast.getState().queue).toHaveLength(1)
  })

  it('leaving the world closes the open notebook, so it does not reopen by itself on return', async () => {
    useGame.setState({ lore: { x: 27, y: 6 } })
    const view = wrap(<LoreStandPanel />)
    await screen.findByRole('dialog', { name: "Dr Wani's Rainforest Notebook" })
    view.unmount()
    expect(useGame.getState().lore).toBeNull()
  })

  it("a slow first load of the notebooks can't overwrite the find", async () => {
    const before = state([unfound('greenhaven'), unfound('science_island'), unfound('mathematics_mountains'), unfound('technology_city'), unfound('language_kingdom')])
    api.rpc.mockImplementation(async (fn: string) =>
      fn === 'my_lore' ? new Promise((r) => setTimeout(() => r({ data: before, error: null }), 150)) : fn === 'find_lore_book' ? { data: api.state, error: null } : { data: null, error: null },
    )
    useGame.setState({ lore: { x: 27, y: 6 } })
    wrap(<LoreStandPanel />)
    expect(await screen.findByRole('dialog', { name: "Dr Wani's Rainforest Notebook" })).toBeTruthy()
    await act(() => new Promise((r) => setTimeout(r, 300)))
    expect(screen.getByRole('dialog', { name: "Dr Wani's Rainforest Notebook" })).toBeTruthy()
  })

  it("a page says which language it is in, and turning pages is announced and keeps focus", async () => {
    wrap(<LoreTab uid="u" />)
    fireEvent.click(await screen.findByRole('button', { name: /Dr Wani's Rainforest Notebook/ }))
    expect(screen.getByText('I set up my tent at Kem Sains today.').closest('[lang]')?.getAttribute('lang')).toBe('en')
    expect(screen.getByText('Page 1 of 5').getAttribute('aria-live')).toBe('polite')
    const next = screen.getByRole('button', { name: 'Next page' })
    for (let i = 0; i < 4; i++) fireEvent.click(next)
    expect(screen.getByText('Page 5 of 5')).toBeTruthy()
    expect(next.hasAttribute('disabled')).toBe(false)
    expect(next.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(next)
    expect(screen.getByText('Page 5 of 5')).toBeTruthy()
  })

  it('another account on the same device starts with no pages already told', async () => {
    useLoreToast.setState({ uid: 'someone-else', queue: [], seen: new Set(['science_island:2']) })
    api.state = state([unfound('greenhaven'), science([{}, { new: true }]), unfound('mathematics_mountains'), unfound('technology_city'), unfound('language_kingdom')])
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><LoreWatcher uid="u" /></QueryClientProvider>)
    await waitFor(() => expect(useLoreToast.getState().queue).toHaveLength(1))
  })

  it('pages and a pet charm arriving together make one notice, shown once', async () => {
    api.state = state([unfound('greenhaven'), science([{}, { new: true }, { open: true, new: true }, { open: true, new: true }]), unfound('mathematics_mountains'), unfound('technology_city'), unfound('language_kingdom')])
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={client}><LoreWatcher uid="u" /><LoreToast /></QueryClientProvider>)
    const toast = await screen.findByRole('status')
    expect(within(toast).getByText('New notebook pages: 3')).toBeTruthy()
    expect(within(toast).getByText("Dr Wani's Rainforest Notebook")).toBeTruthy()
    expect(within(toast).getByText('Magnifier pendant for your pet!')).toBeTruthy()
    expect(useLoreToast.getState().queue).toHaveLength(1)
    await act(() => client.invalidateQueries({ queryKey: ['lore'] }))
    expect(useLoreToast.getState().queue).toHaveLength(1)
  })
})
