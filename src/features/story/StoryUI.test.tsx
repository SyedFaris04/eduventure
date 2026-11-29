import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { initI18n } from '../../i18n'
import { useGame } from '../../game/store'
import { ALL_QUESTS, CHAPTER_ONE } from './chapters'
import type { StoryState } from './storyRules'

const rpc = vi.hoisted(() => vi.fn(async () => ({ data: { quest: null, done: [] } as unknown, error: null })))
vi.mock('../../services/supabase', () => ({ supabase: { rpc }, isSupabaseConfigured: true }))

const { useStory, useStoryStore } = await import('./storyApi')
const { QuestTracker } = await import('./QuestTracker')
const { QuestReward } = await import('./QuestReward')
const { NextQuest } = await import('./NextQuest')
const { DialogueBox } = await import('../world/DialogueBox')

const at = (id: string, step: number, progress = 0, done: string[] = []): StoryState => {
  const q = ALL_QUESTS.find((x) => x.id === id)!
  return { quest: { id, chapter: 'greenhaven', giver: q.giver, step, steps: q.steps, progress }, done }
}
const wrap = (ui: React.ReactNode) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>)

describe('story in the world', () => {
  beforeAll(async () => {
    await initI18n()
  })
  afterEach(() => {
    rpc.mockClear()
    useStoryStore.setState({ state: null, reward: null })
    useGame.setState({ dialogue: null, jetty: false })
  })

  it('the tracker shows the quest and what to do next, with the count the server has seen', () => {
    useStoryStore.setState({ state: at('gh_supplies', 2, 1) })
    wrap(<QuestTracker />)
    expect(screen.getByText("Nori's Missing Supplies")).toBeTruthy()
    expect(screen.getByText('Wood for Nori: 1/3')).toBeTruthy()
  })

  it('the quest list shows what is done, what is now and what comes later', () => {
    useStoryStore.setState({ state: at('gh_supplies', 1, 0, ['gh_arrival']) })
    wrap(<QuestTracker />)
    fireEvent.click(screen.getByRole('button', { name: /Open the quest list/ }))
    const list = screen.getByRole('list', { name: 'Quests' })
    expect(list.textContent).toMatch(/A Guardian Arrives.*Done/)
    expect(list.textContent).toMatch(/Nori's Missing Supplies.*Now/)
    expect(list.textContent).toMatch(/Restore the Knowledge Crystal.*Later/)
  })

  it('the quest list shows the chapter under way', () => {
    useStoryStore.setState({ state: at('sc_samples', 2, 1, CHAPTER_ONE.map((q) => q.id).concat('sc_station')) })
    wrap(<QuestTracker />)
    expect(screen.getByText('Herbs for Dr. Aisyah: 1/3')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Open the quest list/ }))
    expect(screen.getByText('Chapter 2 · The Withering Forest')).toBeTruthy()
    const list = screen.getByRole('list', { name: 'Quests' })
    expect(list.textContent).toMatch(/The Research Station.*Done.*Collect Samples.*Now.*Raja Rafflesia.*Later/)
    expect(list.textContent).not.toMatch(/A Guardian Arrives/)
  })

  it('talking to the person the story needs tells that part of the story, then tells the server', async () => {
    useStoryStore.setState({ state: at('gh_arrival', 1) })
    useGame.setState({ dialogue: { npc: 'elder', page: 0, story: { quest: 'gh_arrival', step: 1, kind: 'talk' } } })
    wrap(<DialogueBox playerName="Aina" />)
    expect(screen.getByText(/Ah, Aina! You've come just in time/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('story_sync', { p_event: 'talk', p_target: 'elder' }))
  })

  it("handing over to Nori asks the server to take whatever the step needs; Pak Hamid's story opens the boat list", async () => {
    useGame.setState({ dialogue: { npc: 'shopkeeper', page: 0, story: { quest: 'gh_supplies', step: 2, kind: 'deliver' } } })
    const { unmount } = wrap(<DialogueBox playerName="Aina" />)
    expect(screen.getByText(/Have you found the wood/)).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: 'Close' }).at(-1)!) // the X (a one-page talk's Next also says Close)
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('story_sync', { p_event: 'deliver', p_target: '*' }))
    unmount()
    useGame.setState({ dialogue: { npc: 'boatman', page: 0, story: { quest: 'gh_voyage', step: 1, kind: 'talk' } } })
    wrap(<DialogueBox playerName="Aina" />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Close' }).at(-1)!)
    await waitFor(() => expect(useGame.getState().jetty).toBe(true))
  })

  it('Home shows the next quest, and says so when every chapter is done', () => {
    useStoryStore.setState({ state: at('gh_corruption', 2, 2, ['gh_arrival', 'gh_supplies']) })
    const { unmount } = wrap(<NextQuest />)
    expect(screen.getByText('Confused Monsters')).toBeTruthy()
    expect(screen.getByText('Calm confused monsters in Greenhaven Kampung: 2/3')).toBeTruthy()
    unmount()
    useStoryStore.setState({ state: { quest: null, done: ALL_QUESTS.map((q) => q.id) } })
    wrap(<NextQuest />)
    expect(screen.getByText(/finished every chapter so far/)).toBeTruthy()
  })

  it("another player signing in on this device clears the last one's story at once", () => {
    useStoryStore.setState({ uid: 'player-a', state: at('gh_crystal', 2) })
    renderHook(() => useStory('player-b'), { wrapper: ({ children }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider> })
    expect(useStoryStore.getState()).toMatchObject({ uid: 'player-b', state: null })
  })

  it('a finished quest shows its rewards and the next quest, once', () => {
    useStoryStore.setState({
      state: at('gh_supplies', 1, 0, ['gh_arrival']),
      reward: { quest: 'gh_arrival', xp: 30, gold: 20, item: 'leaf_crown', leveled_up: true, totals: { xp: 130, level: 2, gold: 40 } },
    })
    wrap(<QuestReward />)
    expect(screen.getByText('Quest complete!')).toBeTruthy()
    expect(screen.getByText('+30 XP')).toBeTruthy()
    expect(screen.getByText('+20 gold')).toBeTruthy()
    expect(screen.getByText('New item: Leaf Crown')).toBeTruthy()
    expect(screen.getByText('Level up!')).toBeTruthy()
    expect(screen.getByText("Next: Nori's Missing Supplies")).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(useStoryStore.getState().reward).toBeNull()
  })
})
