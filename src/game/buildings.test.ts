import { describe, expect, it } from 'vitest'
import sql from '../../supabase/migrations/20261130120000_island_production.sql?raw'
import { BUILDINGS, readyToCollect, storedNow, type MyBuilding } from './buildings'
import { UNLOCKS } from './unlocks'
import { parseMap } from './map'
import { MY_ISLAND } from './maps/my_island'
import { reachable } from './reach.testutil'
import { WorldSim } from './sim'

const island = parseMap(MY_ISLAND)
const plots = island.props.filter((p) => (BUILDINGS.map((b) => b.id) as string[]).includes(p.kind))

const camp: MyBuilding = { id: 'lumber_camp', resource: 'wood', unlock_level: 2, level: 1, per_hour: 6, capacity: 40, stored: 3, next: null }

describe('production buildings (display only; the server decides)', () => {
  it('match the server: what each makes and the level it opens at, in order', () => {
    const rows = [...sql.matchAll(/\('(\w+)', '(\w+)', (\d+), (\d+)\)/g)].map((m) => ({ id: m[1], resource: m[2], unlockLevel: Number(m[3]) }))
    expect(BUILDINGS).toEqual(rows)
  })

  it('show up in the level-up list of unlocks', () => {
    for (const b of BUILDINGS) expect(UNLOCKS).toContainEqual({ level: b.unlockLevel, kind: 'building', key: b.id })
  })

  it('count up between visits to the server, and stop at the storage', () => {
    expect(storedNow(camp, 0)).toBe(3)
    expect(storedNow(camp, 599)).toBe(3)
    expect(storedNow(camp, 600)).toBe(4)
    expect(storedNow(camp, 3600 * 24)).toBe(40)
    expect(storedNow({ ...camp, level: 0, per_hour: 0, stored: 0 }, 3600)).toBe(0)
  })

  it('look ready to collect from a quarter full (the bubble over the building)', () => {
    expect(readyToCollect({ ...camp, stored: 9 })).toBe(false)
    expect(readyToCollect({ ...camp, stored: 10 })).toBe(true)
    expect(readyToCollect({ ...camp, level: 0, stored: 0 })).toBe(false)
  })
  it('stand on a plot in each sand corner of My island, outside the build area, each reachable on foot', () => {
    expect(plots.map((p) => p.kind).sort()).toEqual(BUILDINGS.map((b) => b.id).sort())
    const open = reachable(island, island.arrival)
    for (const p of plots) {
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const [x, y] = [p.x + dx, p.y + dy]
        expect(x < 4 || x > 27 || y < 4 || y > 27, `${p.kind} at ${x},${y} is in the build area`).toBe(true)
        expect(open.has(`${x},${y}`), `${p.kind} blocks its own tiles`).toBe(false)
      }
      const beside = [[-1, 0], [2, 0], [0, -1], [0, 2], [-1, 1], [2, 1], [1, -1], [1, 2]].some(([dx, dy]) => open.has(`${p.x + dx},${p.y + dy}`))
      expect(beside, `${p.kind} can be reached`).toBe(true)
    }
  })

  it('walking up to a plot offers it', () => {
    const camp = plots.find((p) => p.kind === 'lumber_camp')!
    const sim = new WorldSim(island, () => 0.5, { start: { x: camp.x + 2.5, y: camp.y + 1 } })
    expect(sim.prompt()).toEqual({ kind: 'building', id: 'lumber_camp' })
  })
})
