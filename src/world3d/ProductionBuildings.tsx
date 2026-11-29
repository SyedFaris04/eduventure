import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import type { Group, Mesh } from 'three'
import type { GameMap } from '../game/map'
import { BUILDINGS, isBuilding, type BuildingId } from '../game/buildings'
import { buildBubble, buildBuilding } from './props/productionModels'

/** What a plot shows: the building's level (0 = empty plot) and whether a "ready" bubble floats over it. */
export type PlotLook = { id: BuildingId; level: number; ready: boolean }

/** My island's production plots (decision #76), one in each sand corner, each 2 × 2 tiles from its prop's tile. */
export function ProductionBuildings({ map, plots, reduced }: { map: GameMap; plots: PlotLook[]; reduced: boolean }) {
  const spots = useMemo(() => map.props.filter((p) => isBuilding(p.kind)), [map])
  return (
    <>
      {spots.map((s) => {
        const id = s.kind as BuildingId
        const look = plots.find((p) => p.id === id)
        return <Plot key={id} id={id} level={look?.level ?? 0} ready={look?.ready ?? false} x={s.x + 1} z={s.y + 1} reduced={reduced} />
      })}
    </>
  )
}

function Plot({ id, level, ready, x, z, reduced }: { id: BuildingId; level: number; ready: boolean; x: number; z: number; reduced: boolean }) {
  const model = useMemo(() => buildBuilding(id, level), [id, level])
  const resource = BUILDINGS.find((b) => b.id === id)!.resource
  const bubble = useMemo(() => (ready ? buildBubble(resource) : null), [ready, resource])
  const bob = useRef<Group>(null)
  useEffect(() => {
    model.traverse((o) => void ((o as Mesh).isMesh && ((o as Mesh).receiveShadow = true)))
  }, [model])
  useFrame(() => {
    if (bob.current && !reduced) bob.current.position.y = 2 + Math.sin(performance.now() / 400) * 0.08
  })
  return (
    <group position={[x, 0, z]}>
      <primitive object={model} />
      {bubble && (
        <group ref={bob} position={[0, 2, 0]}>
          <Billboard>
            <primitive object={bubble} />
          </Billboard>
        </group>
      )}
    </group>
  )
}
