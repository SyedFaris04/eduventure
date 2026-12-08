import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, MeshStandardMaterial } from 'three'
import type { GameMap } from '../game/map'
import { VAULT_DOOR } from '../features/expedition/door'

const box = new BoxGeometry(1, 1, 1)
const stone = new MeshStandardMaterial({ color: '#8b8f99', roughness: 0.95 })
const lintel = new MeshStandardMaterial({ color: '#6f7380', roughness: 0.95 })
const sealed = new MeshStandardMaterial({ color: '#4d4a48', roughness: 0.9 })

/**
 * The Lost Treasure vault door in Greenhaven's hillside (decision #94): a sealed stone slab until the player has all
 * five map fragments, then a glowing doorway. Drawn on its own because its look follows the player's expedition.
 */
export function VaultDoor({ map, open, reduced }: { map: GameMap; open: boolean; reduced: boolean }) {
  const lit = useMemo(() => new MeshStandardMaterial({ color: '#ffd77a', emissive: '#ffb93d', emissiveIntensity: 1.1, roughness: 0.4 }), [])
  useFrame(() => {
    if (!open || reduced) return
    lit.emissiveIntensity = 1 + Math.sin(performance.now() / 400) * 0.25
  })
  if (map.id !== VAULT_DOOR.place) return null
  // The doorway faces south (+z), towards the tile in front of it.
  return (
    <group position={[VAULT_DOOR.x + 0.5, 0, VAULT_DOOR.y + 0.5]} name={open ? 'vault-door-open' : 'vault-door-sealed'}>
      <mesh geometry={box} material={stone} position={[-0.5, 0.9, 0]} scale={[0.32, 1.8, 0.7]} castShadow receiveShadow />
      <mesh geometry={box} material={stone} position={[0.5, 0.9, 0]} scale={[0.32, 1.8, 0.7]} castShadow receiveShadow />
      <mesh geometry={box} material={lintel} position={[0, 1.92, 0]} scale={[1.4, 0.3, 0.76]} castShadow receiveShadow />
      <mesh geometry={box} material={open ? lit : sealed} position={[0, 0.85, 0.12]} scale={[0.7, 1.7, 0.1]} />
    </group>
  )
}
