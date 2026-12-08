import { describe, expect, it } from 'vitest'
import { Box3, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { buildVaultDoor } from './VaultDoor'

const size = (o: ReturnType<typeof buildVaultDoor>) => {
  o.updateMatrixWorld(true)
  const box = new Box3().setFromObject(o)
  return { size: box.getSize(new Vector3()), minY: box.min.y }
}
const glows = (o: ReturnType<typeof buildVaultDoor>) => {
  let lit = false
  o.traverse((c) => {
    if (c instanceof Mesh && c.material instanceof MeshStandardMaterial && c.material.emissiveIntensity > 0 && c.material.emissive.getHex() !== 0) lit = true
  })
  return lit
}

// Review finding (spec: "before that, the hillside is plain"): the door shows only to a player with all five fragments.
describe('the vault door', () => {
  it('is a plain hillside boulder until the player has all five fragments', () => {
    const sealed = buildVaultDoor(false)
    expect(sealed.name).toBe('vault-boulder')
    const { size: s, minY } = size(sealed)
    expect(s.y).toBeLessThanOrEqual(1.2)
    expect(Math.abs(minY)).toBeLessThanOrEqual(0.05)
    expect(glows(sealed)).toBe(false)
  })

  it('then a glowing doorway', () => {
    const open = buildVaultDoor(true)
    expect(open.name).toBe('vault-door-open')
    const { size: s, minY } = size(open)
    expect(s.y).toBeGreaterThan(1.8)
    expect(s.x).toBeLessThanOrEqual(1.6)
    expect(Math.abs(minY)).toBeLessThanOrEqual(0.05)
    expect(glows(open)).toBe(true)
  })
})
