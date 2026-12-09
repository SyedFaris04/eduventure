import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseMap } from './map'
import { GREENHAVEN } from './maps/greenhaven'
import { SCIENCE_ISLAND } from './maps/science_island'
import { MATHEMATICS_MOUNTAINS } from './maps/mathematics_mountains'
import { TECHNOLOGY_CITY } from './maps/technology_city'
import { LANGUAGE_KINGDOM } from './maps/language_kingdom'
import { reachable } from './reach.testutil'
import { WorldSim } from './sim'

// The explorer's notebooks' reading stands (decision #96): where content/lore says, so the server finds the book there.
const MAPS = [GREENHAVEN, SCIENCE_ISLAND, MATHEMATICS_MOUNTAINS, TECHNOLOGY_CITY, LANGUAGE_KINGDOM].map(parseMap)
type Book = { place: string; stand: { x: number; y: number }; landmark: { kind: 'prop' | 'npc'; id: string } }
const book = (place: string) => JSON.parse(readFileSync(`content/lore/${place}.json`, 'utf8')) as Book
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]]

describe('reading stands', () => {
  it('stand where the content file says, one on every island, beside its landmark', () => {
    for (const m of MAPS) {
      const b = book(m.id)
      const stands = m.props.filter((p) => p.kind === 'lore_stand')
      expect(stands.map((s) => `${s.x},${s.y}`), m.id).toEqual([`${b.stand.x},${b.stand.y}`])
      const marks = b.landmark.kind === 'npc' ? m.npcs.filter((n) => n.id === b.landmark.id) : m.props.filter((p) => p.kind === b.landmark.id)
      expect(marks, `${m.id} has one ${b.landmark.id}`).toHaveLength(1)
      expect(Math.max(Math.abs(marks[0].x - b.stand.x), Math.abs(marks[0].y - b.stand.y)), `${m.id} stand by its landmark`).toBeLessThanOrEqual(2)
    }
  })

  it('can each be reached on foot from where the player arrives', () => {
    for (const m of MAPS) {
      const { stand } = book(m.id)
      const open = reachable(m, m.arrival)
      expect(SIDES.some(([dx, dy]) => open.has(`${stand.x + dx},${stand.y + dy}`)), `${m.id} stand`).toBe(true)
    }
  })

  it('beside a stand the hero is offered Read, not a villager or a chest', () => {
    for (const m of MAPS) {
      const { stand } = book(m.id)
      const [dx, dy] = SIDES.find(([a, b]) => !m.blocked(stand.x + a, stand.y + b))!
      const sim = new WorldSim(m, () => 0.5, { start: { x: stand.x + dx, y: stand.y + dy } })
      sim.monsters.length = 0
      expect(sim.prompt(), m.id).toEqual({ kind: 'lore', x: stand.x, y: stand.y })
    }
  })
})
