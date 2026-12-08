import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseMap } from '../../game/map'
import { PLACES, type PlaceId } from '../../game/places'
import { reachable } from '../../game/reach.testutil'

// The Lost Treasure Expedition's clues (decision #94). The file holds the answer spots, so only tests and the
// generator read it; the app gets clue text from the server.
type Version = { en: string; ms: string; hint_en: string; hint_ms: string }
type Clue = {
  idx: number
  place: PlaceId
  spot: { x: number; y: number }
  landmark: { kind: 'prop' | 'npc'; id: string }
  subject: string
  objective: string
  source: string
  licence: string
  solution: string
  versions: Record<'under13' | 'teen' | 'adult', Version>
}
const clues = (JSON.parse(readFileSync('content/expeditions/lost-treasure.json', 'utf8')) as { clues: Clue[] }).clues

const ORDER = ['greenhaven', 'science_island', 'mathematics_mountains', 'technology_city', 'language_kingdom']
const LANDMARKS = [['prop', 'well'], ['npc', 'scientist'], ['prop', 'abacus_gate'], ['prop', 'robot_statue'], ['prop', 'language_hall']]

const appFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) return appFiles(p)
    return /\.tsx?$/.test(f) && !/\.test\.tsx?$|\.testutil\.ts$/.test(f) ? [p] : []
  })

describe('the Lost Treasure clues', () => {
  it('has five clues, one per island, in order', () => {
    expect(clues.map((c) => c.idx)).toEqual([1, 2, 3, 4, 5])
    expect(clues.map((c) => c.place)).toEqual(ORDER)
    expect(clues.map((c) => [c.landmark.kind, c.landmark.id])).toEqual(LANDMARKS)
  })

  it('every spot is walkable, reachable from the jetty and within 2 tiles of its one landmark', async () => {
    for (const c of clues) {
      const map = parseMap(await PLACES[c.place].load!())
      expect(map.blocked(c.spot.x, c.spot.y), `${c.place} spot blocked`).toBe(false)
      expect(reachable(map, map.arrival).has(`${c.spot.x},${c.spot.y}`), `${c.place} spot unreachable`).toBe(true)
      const marks = c.landmark.kind === 'npc' ? map.npcs.filter((n) => n.id === c.landmark.id) : map.props.filter((p) => p.kind === c.landmark.id)
      expect(marks, `${c.place} has exactly one ${c.landmark.id}`).toHaveLength(1)
      expect(Math.max(Math.abs(marks[0].x - c.spot.x), Math.abs(marks[0].y - c.spot.y)), `${c.place} spot near its landmark`).toBeLessThanOrEqual(2)
    }
  })

  it('every version has its text and hint in English and Malay', () => {
    for (const c of clues)
      for (const band of ['under13', 'teen', 'adult'] as const)
        for (const k of ['en', 'ms', 'hint_en', 'hint_ms'] as const) expect(c.versions[band]?.[k]?.trim(), `clue ${c.idx} ${band} ${k}`).toBeTruthy()
  })

  it('every clue names its subject, objective, source, licence and solution', () => {
    for (const c of clues) for (const k of ['subject', 'objective', 'source', 'licence', 'solution'] as const) expect(c[k]?.trim(), `clue ${c.idx} ${k}`).toBeTruthy()
  })

  it('the app never imports the clue file', () => {
    const leaks = appFiles('src').filter((f) => readFileSync(f, 'utf8').includes('content/expeditions'))
    expect(leaks).toEqual([])
  })
})
