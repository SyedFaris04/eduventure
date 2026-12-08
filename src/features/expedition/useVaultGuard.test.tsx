import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import type { Expedition } from './expeditionApi'

const state = vi.hoisted(() => ({ setPlace: vi.fn() }))
vi.mock('../../game/placeStore', async (load) => ({ ...(await load<typeof import('../../game/placeStore')>()), setPlace: state.setPlace }))
const { useVaultGuard } = await import('./useVaultGuard')

const exp = (complete: boolean): Expedition => ({
  id: 'lt', name: 'Lost Treasure Expedition', ends_at: '2027-01-03T16:00:00Z', preview: false, found: complete ? [1, 2, 3, 4, 5] : [1], total: 5,
  clue: null, complete, vault_opened: false, can_open_vault: complete,
})

// Review Focus 1: the game remembers the last place, so a player can reload into the vault after it has closed to them.
describe('useVaultGuard', () => {
  afterEach(() => state.setPlace.mockReset())

  it("a player who can't use the vault is sent to Greenhaven", () => {
    renderHook(() => useVaultGuard('treasure_vault', exp(false), true))
    expect(state.setPlace).toHaveBeenCalledWith('greenhaven')
    state.setPlace.mockReset()
    renderHook(() => useVaultGuard('treasure_vault', null, true))
    expect(state.setPlace).toHaveBeenCalledWith('greenhaven')
  })

  it('a player with all five fragments stays', () => {
    renderHook(() => useVaultGuard('treasure_vault', exp(true), true))
    expect(state.setPlace).not.toHaveBeenCalled()
  })

  it('waits until the expedition has loaded, and leaves other places alone', () => {
    renderHook(() => useVaultGuard('treasure_vault', undefined, false))
    renderHook(() => useVaultGuard('greenhaven', null, true))
    expect(state.setPlace).not.toHaveBeenCalled()
  })
})
