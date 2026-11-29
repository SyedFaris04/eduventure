import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { initI18n } from '../../i18n'
import { useGame } from '../../game/store'
import { usePlace } from '../../game/placeStore'
import type { MyBuilding } from '../../game/buildings'

vi.mock('../authentication/useSession', () => ({ useSession: () => ({ session: { user: { id: 'u' } } }) }))
vi.mock('../character/useCharacter', () => ({ useProgression: () => ({ data: { xp: 400, level: 3, gold: 300 } }) }))
vi.mock('../harvest/harvestApi', () => ({ materialsKey: () => ['materials'], useMaterials: () => ({ data: { materials: { wood: 10, stone: 5, herbs: 0, crystal: 0 }, tools: [] } }) }))

const row = (over: Partial<MyBuilding>): MyBuilding => ({
  id: 'lumber_camp', resource: 'wood', unlock_level: 2, level: 1, per_hour: 6, capacity: 40, stored: 12,
  next: { level: 2, gold: 200, wood: 0, stone: 20, per_hour: 8, capacity: 60 }, ...over,
})
const api = vi.hoisted(() => ({ list: [] as unknown[], buyBuilding: vi.fn(), upgradeBuilding: vi.fn(), collectBuilding: vi.fn() }))
vi.mock('./productionApi', async (orig) => ({
  ...(await orig<object>()),
  useBuildings: () => ({ data: { list: api.list, at: Date.now() } }),
  buyBuilding: api.buyBuilding,
  upgradeBuilding: api.upgradeBuilding,
  collectBuilding: api.collectBuilding,
}))

const { ProductionPanel } = await import('./ProductionPanel')
const { ProductionError } = await import('./productionApi')
const show = (id: MyBuilding['id'] = 'lumber_camp') => {
  useGame.setState({ building: id })
  return render(<QueryClientProvider client={new QueryClient()}><ProductionPanel /></QueryClientProvider>)
}

describe('a production building on My island', () => {
  beforeAll(async () => {
    await initI18n()
  })
  beforeEach(() => {
    api.list = [row({}), row({ id: 'gold_mine', resource: 'gold', unlock_level: 5, level: 0, stored: 0, per_hour: 0, capacity: 0, next: { level: 1, gold: 400, wood: 0, stone: 0, per_hour: 4, capacity: 40 } })]
  })
  afterEach(() => {
    useGame.setState({ building: null })
    usePlace.setState({ visiting: null })
    vi.clearAllMocks()
  })

  it('an empty plot is built with gold once the player is the right level', async () => {
    api.list = [row({ level: 0, stored: 0, next: { level: 1, gold: 150, wood: 0, stone: 0, per_hour: 6, capacity: 40 } })]
    api.buyBuilding.mockResolvedValue({ level: 1, gold: 150 })
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Build for 150 gold' }))
    expect(api.buyBuilding).toHaveBeenCalledWith('lumber_camp')
    expect(await screen.findByText('Built! It starts making wood now.')).toBeTruthy()
  })

  it('a plot that opens later says when, with nothing to press', () => {
    show('gold_mine')
    expect(screen.getByText('Opens at level 5')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Build for/ })).toBeNull()
  })

  it('shows what it makes and what is waiting, and collects it', async () => {
    api.collectBuilding.mockResolvedValue({ amount: 12, resource: 'wood', gold: 300 })
    show()
    expect(screen.getByText('Level 1 of 5')).toBeTruthy()
    expect(screen.getByText('6 wood an hour · holds 40')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Collect 12' }))
    expect(api.collectBuilding).toHaveBeenCalledWith('lumber_camp')
    expect(await screen.findByText('+12 wood')).toBeTruthy()
  })

  it('says when storage is full (it has stopped), and what the server refused', async () => {
    api.list = [row({ stored: 40 })]
    api.collectBuilding.mockRejectedValue(new ProductionError('production.errors.nothing'))
    show()
    expect(screen.getByText('Full! It has stopped until you collect.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Collect 40' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Nothing to collect yet.')
  })

  it('an upgrade shows what it gives and costs; short of stone, it waits', () => {
    show()
    expect(screen.getByText('Level 2: 8 an hour, holds 60')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Upgrade' }) as HTMLButtonElement).disabled).toBe(true) // 5 stone of 20
  })

  it('on a friend’s island it only shows the level: nothing to buy or collect', () => {
    usePlace.setState({ visiting: { code: 'ABC123', name: 'Aisha', items: [], buildings: [{ id: 'lumber_camp', level: 3 }] } })
    show()
    expect(screen.getByText("Level 3. Only the island's owner can collect from it.")).toBeTruthy()
    expect(screen.queryAllByRole('button').map((b) => b.textContent)).toEqual([''])  // just the close button
  })
})
