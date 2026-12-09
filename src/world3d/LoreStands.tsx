import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, CylinderGeometry, MeshBasicMaterial, MeshStandardMaterial, OctahedronGeometry, type Group } from 'three'
import type { GameMap } from '../game/map'

const box = new BoxGeometry(1, 1, 1)
const post = new CylinderGeometry(0.06, 0.09, 1, 8)
const wood = new MeshStandardMaterial({ color: '#7a4f2c', roughness: 0.85 })
const cover = new MeshStandardMaterial({ color: '#3f7a5a', roughness: 0.7 })
const paper = new MeshStandardMaterial({ color: '#f4ecd8', roughness: 0.9 })
const sparkGeo = new OctahedronGeometry(0.06)
const spark = new MeshBasicMaterial({ color: '#fff3a0' })

/** Each island's reading stand: an explorer's notebook open on a wooden lectern (decision #96); it twinkles until found. */
export function LoreStands({ map, found, reduced }: { map: GameMap; found: boolean; reduced: boolean }) {
  const stands = useMemo(() => map.props.filter((p) => p.kind === 'lore_stand'), [map])
  return (
    <>
      {stands.map((s) => (
        <Stand key={`${s.x},${s.y}`} x={s.x + 0.5} z={s.y + 0.5} found={found} reduced={reduced} />
      ))}
    </>
  )
}

function Stand({ x, z, found, reduced }: { x: number; z: number; found: boolean; reduced: boolean }) {
  const twinkle = useRef<Group>(null)
  useFrame(() => {
    if (!twinkle.current || reduced) return
    const t = performance.now() / 1000
    twinkle.current.rotation.y = t * 1.2
    twinkle.current.position.y = 1.05 + Math.sin(t * 2.5) * 0.05
  })
  return (
    <group position={[x, 0, z]} rotation={[0, Math.PI / 4, 0]} name={found ? 'lore-stand-found' : 'lore-stand'}>
      <mesh geometry={box} material={wood} position={[0, 0.03, 0]} scale={[0.46, 0.06, 0.36]} castShadow />
      <mesh geometry={post} material={wood} position={[0, 0.4, 0]} scale={[1, 0.7, 1]} castShadow />
      {/* The sloping desk, and the open book on it. */}
      <group position={[0, 0.78, 0]} rotation={[-0.45, 0, 0]}>
        <mesh geometry={box} material={wood} scale={[0.56, 0.05, 0.4]} castShadow />
        <mesh geometry={box} material={cover} position={[0, 0.04, 0]} scale={[0.5, 0.03, 0.34]} />
        <mesh geometry={box} material={paper} position={[-0.115, 0.065, 0]} rotation={[0, 0, 0.08]} scale={[0.22, 0.025, 0.3]} />
        <mesh geometry={box} material={paper} position={[0.115, 0.065, 0]} rotation={[0, 0, -0.08]} scale={[0.22, 0.025, 0.3]} />
      </group>
      {!found && (
        <group ref={twinkle} position={[0, 1.05, 0]}>
          <mesh geometry={sparkGeo} material={spark} />
        </group>
      )}
    </group>
  )
}
