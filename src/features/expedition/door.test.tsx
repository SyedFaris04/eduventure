import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { areaAt, parseMap } from '../../game/map'
import { INTERACT_RANGE } from '../../game/movement'
import { isPrivatePlace, PLACES } from '../../game/places'
import { canStandBeside, reachable } from '../../game/reach.testutil'
import { initI18n } from '../../i18n'
import { useGame } from '../../game/store'
import { usePlace } from '../../game/placeStore'
import { JettyPanel } from '../world/JettyPanel'
import { DOOR_FRONT, VAULT_DOOR } from './door'

describe('the vault door and the vault', () => {
  it("the door is in Greenhaven's hillside, reachable", async () => {
    const map = parseMap(await PLACES.greenhaven.load!())
    expect(VAULT_DOOR.place).toBe('greenhaven')
    expect(map.blocked(VAULT_DOOR.x, VAULT_DOOR.y)).toBe(true)
    expect(areaAt(map, { x: VAULT_DOOR.x + 0.5, y: VAULT_DOOR.y + 0.5 })).toBe('Lereng Batu')
    expect(map.blocked(DOOR_FRONT.x, DOOR_FRONT.y)).toBe(false)
    expect(reachable(map, map.arrival).has(`${DOOR_FRONT.x},${DOOR_FRONT.y}`)).toBe(true)
    expect(Math.hypot(DOOR_FRONT.x - VAULT_DOOR.x, DOOR_FRONT.y - VAULT_DOOR.y)).toBeLessThanOrEqual(INTERACT_RANGE)
  })

  it('the vault: its chest and exit are reachable, and it is private', async () => {
    const map = parseMap(await PLACES.treasure_vault.load!())
    const r = reachable(map, map.arrival)
    for (const kind of ['vault_chest', 'vault_exit'] as const) {
      const props = map.props.filter((p) => p.kind === kind)
      expect(props, kind).toHaveLength(1)
      expect(map.blocked(props[0].x, props[0].y), kind).toBe(true)
      expect(canStandBeside(r, props[0].x, props[0].y), kind).toBe(true)
    }
    expect(map.monsterCounts).toEqual({})
    expect(map.npcs).toEqual([])
    expect(isPrivatePlace('treasure_vault')).toBe(true)
  })

  it('the boatman never sails to the vault', async () => {
    await initI18n()
    usePlace.setState({ place: 'greenhaven', arriving: false })
    useGame.setState({ jetty: true })
    render(<JettyPanel />)
    expect(screen.queryByText(/vault/i)).toBeNull()
    useGame.setState({ jetty: false })
  })
})
