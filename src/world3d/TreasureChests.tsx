import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, MeshBasicMaterial, MeshStandardMaterial, OctahedronGeometry, type Group } from 'three'
import type { GameMap } from '../game/map'

const box = new BoxGeometry(1, 1, 1)
const wood = new MeshStandardMaterial({ color: '#8a5a32', roughness: 0.8 })
const trim = new MeshStandardMaterial({ color: '#e0b23a', roughness: 0.4, metalness: 0.4 })
const inside = new MeshStandardMaterial({ color: '#3a2412', roughness: 1 })
const sparkGeo = new OctahedronGeometry(0.07)
const spark = new MeshBasicMaterial({ color: '#fff3a0' })

/** The island's hidden treasure chests (decision #71): closed ones twinkle, opened ones stay open. Not instanced: few. */
export function TreasureChests({ map, opened, reduced }: { map: GameMap; opened: Set<string>; reduced: boolean }) {
  const chests = useMemo(() => map.props.filter((p) => p.kind === 'treasure_chest'), [map])
  return (
    <>
      {chests.map((c) => (
        <Chest key={`${c.x},${c.y}`} x={c.x + 0.5} z={c.y + 0.5} open={opened.has(`${c.x},${c.y}`)} reduced={reduced} />
      ))}
    </>
  )
}

function Chest({ x, z, open, reduced }: { x: number; z: number; open: boolean; reduced: boolean }) {
  const twinkle = useRef<Group>(null)
  useFrame(() => {
    if (!twinkle.current || reduced) return
    const t = performance.now() / 1000
    twinkle.current.rotation.y = t * 1.5
    twinkle.current.position.y = 0.78 + Math.sin(t * 3) * 0.06
  })
  return (
    <group position={[x, 0, z]} rotation={[0, Math.PI / 4, 0]} name={open ? 'chest-open' : 'chest-closed'}>
      <mesh geometry={box} material={wood} position={[0, 0.2, 0]} scale={[0.62, 0.4, 0.42]} castShadow />
      <mesh geometry={box} material={trim} position={[0, 0.2, 0]} scale={[0.64, 0.06, 0.44]} />
      {open && <mesh geometry={box} material={inside} position={[0, 0.39, 0]} scale={[0.54, 0.02, 0.34]} />}
      {/* The lid hinges at the back: closed it sits on top, open it leans back. */}
      <group position={[0, 0.4, -0.21]} rotation={[open ? -1.9 : 0, 0, 0]}>
        <mesh geometry={box} material={wood} position={[0, 0.07, 0.21]} scale={[0.62, 0.14, 0.42]} castShadow />
        <mesh geometry={box} material={trim} position={[0, 0.07, 0.21]} scale={[0.1, 0.16, 0.44]} />
      </group>
      {!open && (
        <group ref={twinkle} position={[0, 0.78, 0]}>
          <mesh geometry={sparkGeo} material={spark} />
        </group>
      )}
    </group>
  )
}
