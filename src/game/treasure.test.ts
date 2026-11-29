import { describe, expect, it } from 'vitest'
import sql from '../../supabase/migrations/20261129210000_treasure.sql?raw'
import { parseMap } from './map'
import { GREENHAVEN } from './maps/greenhaven'
import { SCIENCE_ISLAND } from './maps/science_island'
import { MATHEMATICS_MOUNTAINS } from './maps/mathematics_mountains'
import { TECHNOLOGY_CITY } from './maps/technology_city'
import { LANGUAGE_KINGDOM } from './maps/language_kingdom'
import { reachable } from './reach.testutil'
import { WorldSim } from './sim'

const MAPS = [GREENHAVEN, SCIENCE_ISLAND, MATHEMATICS_MOUNTAINS, TECHNOLOGY_CITY, LANGUAGE_KINGDOM].map(parseMap)
const chests = (map: ReturnType<typeof parseMap>) => map.props.filter((p) => p.kind === 'treasure_chest')

describe('treasure chests', () => {
  it('stand where the server has them, three on every island', () => {
    const rows = [...sql.matchAll(/\('(\w+)', (\d+), (\d+)\)/g)].map((m) => `${m[1]} ${m[2]},${m[3]}`).sort()
    const onMaps = MAPS.flatMap((m) => chests(m).map((c) => `${m.id} ${c.x},${c.y}`)).sort()
    expect(onMaps).toEqual(rows)
    for (const m of MAPS) expect(chests(m), m.id).toHaveLength(3)
  })

  it('can each be reached on foot from where the player starts', () => {
    for (const m of MAPS) {
      const open = reachable(m, m.arrival)
      for (const c of chests(m)) {
        const beside = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => open.has(`${c.x + dx},${c.y + dy}`))
        expect(beside, `${m.id} chest at ${c.x},${c.y}`).toBe(true)
      }
    }
  })

  it('a closed chest beside the hero can be opened; an opened one is no longer offered', () => {
    const map = MAPS[0]
    const c = chests(map)[0]
    const sim = new WorldSim(map, () => 0.5, { start: { x: c.x + 1, y: c.y } })
    sim.monsters.length = 0 // nothing else nearby to talk to or fight
    expect(sim.prompt()).toEqual({ kind: 'chest', x: c.x, y: c.y })
    sim.opened = new Set([`${c.x},${c.y}`])
    expect(sim.prompt()?.kind).not.toBe('chest') // (the tree beside it can still be chopped)
  })
})
