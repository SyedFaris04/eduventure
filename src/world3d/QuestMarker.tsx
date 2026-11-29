import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshBasicMaterial, OctahedronGeometry, type Group } from 'three'
import type { WorldSim } from '../game/sim'
import { useStoryStore } from '../features/story/storyApi'
import { markerFor } from '../features/story/storyRules'

const geo = new OctahedronGeometry(0.26)
// Unlit, so the gold reads in shade and at night (festival lighting) alike.
const mat = new MeshBasicMaterial({ color: '#ffd23f' })
const rim = new MeshBasicMaterial({ color: '#7a4a12', wireframe: true })

/** A gold gem bobbing over whoever (or whatever) the story needs next, so a new player sees where to go. */
export function QuestMarker({ sim, reduced }: { sim: WorldSim; reduced: boolean }) {
  const state = useStoryStore((s) => s.state)
  const ref = useRef<Group>(null)
  const at = useMemo(() => {
    const m = markerFor(state)
    if (m?.kind === 'npc') {
      const n = sim.map.npcs.find((x) => x.id === m.id)
      return n ? { x: n.x + 0.5, z: n.y + 0.5, y: 2.05 } : null
    }
    if (m?.kind === 'boss') {
      const b = sim.map.bosses.find((x) => x.id === m.id)
      return b ? { x: b.x + 0.5, z: b.y + 0.5, y: 3.1 } : null
    }
    return null
  }, [state, sim])

  useFrame(() => {
    if (!ref.current || reduced) return
    const t = performance.now() / 1000
    ref.current.position.y = (at?.y ?? 0) + Math.sin(t * 2.4) * 0.12
    ref.current.rotation.y = t * 1.6
  })

  if (!at) return null
  return (
    <group ref={ref} position={[at.x, at.y, at.z]} name="quest-marker">
      <mesh geometry={geo} material={mat} scale={[1, 1.5, 1]} />
      <mesh geometry={geo} material={rim} scale={[1.04, 1.56, 1.04]} />
    </group>
  )
}
