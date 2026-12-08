import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, DodecahedronGeometry, Group, Mesh, MeshStandardMaterial, type BufferGeometry } from 'three'
import type { GameMap } from '../game/map'
import { VAULT_DOOR } from '../features/expedition/door'

const box = new BoxGeometry(1, 1, 1)
const rock = new DodecahedronGeometry(0.5)
const stone = new MeshStandardMaterial({ color: '#8b8f99', roughness: 0.95 })
const stoneDark = new MeshStandardMaterial({ color: '#6f7380', roughness: 0.95 })
const lit = new MeshStandardMaterial({ color: '#ffd77a', emissive: '#ffb93d', emissiveIntensity: 1.1, roughness: 0.4 })

/**
 * The vault's tile in Greenhaven's hillside (decision #94). Until the player has all five map fragments it is a plain
 * boulder (spec: "before that, the hillside is plain"); then a stone doorway, lit from inside, facing south (+z)
 * towards the tile in front of it.
 */
export function buildVaultDoor(open: boolean): Group {
  const g = new Group()
  g.name = open ? 'vault-door-open' : 'vault-boulder'
  const add = (geo: BufferGeometry, mat: MeshStandardMaterial, at: [number, number, number], scale: [number, number, number]) => {
    const m = new Mesh(geo, mat)
    m.position.set(...at)
    m.scale.set(...scale)
    m.castShadow = true
    m.receiveShadow = true
    g.add(m)
  }
  if (!open) {
    add(rock, stone, [0, 0.4, 0], [1.0, 0.8, 0.95])
    add(rock, stoneDark, [0.28, 0.22, 0.22], [0.5, 0.44, 0.5])
    return g
  }
  add(box, stone, [-0.5, 0.9, 0], [0.32, 1.8, 0.7])
  add(box, stone, [0.5, 0.9, 0], [0.32, 1.8, 0.7])
  add(box, stoneDark, [0, 1.92, 0], [1.4, 0.3, 0.76])
  add(box, lit, [0, 0.85, 0.12], [0.7, 1.7, 0.1])
  return g
}

/** Drawn on its own, not with the instanced props, because its look follows the player's expedition. */
export function VaultDoor({ map, open, reduced }: { map: GameMap; open: boolean; reduced: boolean }) {
  const model = useMemo(() => buildVaultDoor(open), [open])
  useFrame(() => {
    if (!open || reduced) return
    lit.emissiveIntensity = 1 + Math.sin(performance.now() / 400) * 0.25
  })
  if (map.id !== VAULT_DOOR.place) return null
  return <primitive object={model} position={[VAULT_DOOR.x + 0.5, 0, VAULT_DOOR.y + 0.5]} />
}
