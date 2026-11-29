import { describe, expect, it } from 'vitest'
import { Box3, type Mesh, type Object3D } from 'three'
import { BUILDING_IDS, MAX_BUILDING_LEVEL } from '../../game/buildings'
import { buildBubble, buildBuilding } from './productionModels'

const meshes = (o: Object3D) => {
  let n = 0
  o.traverse((c) => void ((c as Mesh).isMesh && n++))
  return n
}

describe('production building models', () => {
  it('an empty plot is roped off with a sign', () => {
    const plot = buildBuilding('gold_mine', 0)
    expect(plot.name).toBe('plot')
    expect(meshes(plot)).toBeGreaterThan(4)
  })

  it('every building, at every level, stands inside its 2 × 2 plot and grows as it levels up', () => {
    for (const id of BUILDING_IDS) {
      let last = 0
      for (let level = 1; level <= MAX_BUILDING_LEVEL; level++) {
        const m = buildBuilding(id, level)
        expect(m.name).toBe(`${id}-${level}`)
        const box = new Box3().setFromObject(m, true)
        for (const v of [box.min.x, box.max.x, box.min.z, box.max.z]) expect(Math.abs(v), `${id} ${level}`).toBeLessThanOrEqual(1.05)
        expect(box.max.y, `${id} ${level} height`).toBeLessThan(2.6)
        const parts = meshes(m)
        expect(parts, `${id} ${level} has more to it than the level below`).toBeGreaterThanOrEqual(last)
        last = parts
      }
      expect(meshes(buildBuilding(id, MAX_BUILDING_LEVEL))).toBeGreaterThan(meshes(buildBuilding(id, 1)))
    }
  })

  it('a bubble shows what is ready to collect', () => {
    for (const r of ['gold', 'wood', 'stone', 'herbs'] as const) expect(meshes(buildBubble(r))).toBeGreaterThanOrEqual(2)
  })
})
