import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, CylinderGeometry, DoubleSide, MeshBasicMaterial, OctahedronGeometry, RingGeometry, type Group, type Mesh } from 'three'
import { FINISHER, chargeMote, defeatBurst, facingToward, finisherFx, pillar, slashArc } from './finisher'

const N = 32
const LIFE = 1.3 // seconds
const COLOURS = ['#fff6c2', '#ffd54f', '#ffffff', '#9be7ff']
const MOTES = 12
const RINGS = 3

const glow = (color: string, opacity = 1) =>
  new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, toneMapped: false })
const moteGeo = new OctahedronGeometry(0.09)
const sparkGeo = new OctahedronGeometry(0.16)
const arcGeo = new RingGeometry(0.95, 1.3, 40, 1, 0, Math.PI * 1.2)
const ringGeo = new RingGeometry(0.7, 0.85, 48)
const pillarGeo = new CylinderGeometry(0.42, 0.42, 7, 24, 1, true).translate(0, 3.5, 0)

/**
 * The defeat cutscene's 3D effects (finisher.ts has the timing): power spiralling in to the hero, the glowing arc of
 * the swing, and on the blow a pillar of light, shockwaves over the ground and sparkles bursting from the monster.
 */
export function DefeatBurst() {
  return (
    <>
      <Charge />
      <Slash />
      <Burst />
    </>
  )
}

function Charge() {
  const group = useRef<Group>(null)
  const mat = useMemo(() => glow('#ffb300', 0.9), [])
  useFrame(() => {
    const g = group.current
    if (!g) return
    const t = performance.now() - finisherFx.startedAt
    g.visible = finisherFx.startedAt > 0 && t < FINISHER.attackAt
    if (!g.visible) return
    g.position.set(finisherFx.hx, 0, finisherFx.hz)
    g.children.forEach((c, i) => {
      const m = chargeMote(i, MOTES, t)
      c.position.set(m.x, m.y, m.z)
      c.scale.setScalar(m.size)
      c.rotation.set(t / 120, t / 90, 0)
    })
  })
  return (
    <group ref={group} visible={false}>
      {Array.from({ length: MOTES }, (_, i) => (
        <mesh key={i} geometry={moteGeo} material={mat} />
      ))}
    </group>
  )
}

function Slash() {
  const group = useRef<Group>(null)
  const arc = useRef<Mesh>(null)
  const mat = useMemo(() => glow('#fff3b0', 0), [])
  useFrame(() => {
    const g = group.current
    if (!g || !arc.current) return
    const t = performance.now() - finisherFx.startedAt
    const s = slashArc(t)
    g.visible = finisherFx.startedAt > 0 && s.opacity > 0
    if (!g.visible) return
    const heading = facingToward({ x: finisherFx.hx, y: finisherFx.hz }, { x: finisherFx.fx, y: finisherFx.fz })
    // Between the hero and the monster, upright in the plane of the blow (the camera watches it side-on).
    g.position.set(finisherFx.hx + Math.sin(heading) * 0.55, 0.85, finisherFx.hz + Math.cos(heading) * 0.55)
    g.rotation.set(0, heading - Math.PI / 2, 0)
    arc.current.rotation.z = 2.2 - s.sweep // the arc sweeps down and through
    mat.opacity = s.opacity
  })
  return (
    <group ref={group} visible={false}>
      <group rotation={[0, 0, -0.5]}>
        <mesh ref={arc} geometry={arcGeo} material={mat} />
      </group>
    </group>
  )
}

function Burst() {
  const group = useRef<Group>(null)
  const beam = useRef<Mesh>(null)
  const rings = useRef<(Mesh | null)[]>([])
  const sparks = useRef<Group>(null)
  const dirs = useMemo(() => Array.from({ length: N }, (_, i) => ({ a: (i / N) * Math.PI * 2, up: 2.4 + (i % 4) * 0.8, out: 1.1 + (i % 5) * 0.55 })), [])
  const sparkMats = useMemo(() => COLOURS.map((c) => new MeshBasicMaterial({ color: c, toneMapped: false })), [])
  const beamMat = useMemo(() => glow('#ffe9a0', 0), [])
  const ringMats = useMemo(() => Array.from({ length: RINGS }, () => glow('#fff6c2', 0)), [])
  useFrame(() => {
    const g = group.current
    if (!g) return
    const age = (performance.now() - defeatBurst.at) / 1000
    g.visible = defeatBurst.at > 0 && age < LIFE
    if (!g.visible) return
    g.position.set(defeatBurst.x, 0, defeatBurst.z)
    const k = age / LIFE
    sparks.current?.children.forEach((c, i) => {
      const d = dirs[i]
      c.position.set(Math.cos(d.a) * d.out * age, 0.5 + d.up * age - 3.2 * age * age, Math.sin(d.a) * d.out * age)
      c.rotation.set(age * 6, age * 8, 0)
      c.scale.setScalar(Math.max(0, 1 - k))
    })
    const p = pillar(age)
    if (beam.current) beam.current.scale.set(p.width, 1, p.width)
    beamMat.opacity = p.opacity
    // Three shockwaves, one after another, spreading over the ground.
    rings.current.forEach((r, i) => {
      if (!r) return
      const rk = Math.max(0, Math.min(1, (age - i * 0.12) / 0.8))
      r.scale.setScalar(0.3 + rk * (3 + i))
      ringMats[i].opacity = rk > 0 && rk < 1 ? 0.85 * (1 - rk) : 0
    })
  })
  return (
    <group ref={group} visible={false}>
      <group ref={sparks}>
        {dirs.map((_, i) => (
          <mesh key={i} geometry={sparkGeo} material={sparkMats[i % sparkMats.length]} />
        ))}
      </group>
      <mesh ref={beam} geometry={pillarGeo} material={beamMat} />
      {ringMats.map((m, i) => (
        <mesh key={i} ref={(r) => void (rings.current[i] = r)} geometry={ringGeo} material={m} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} />
      ))}
    </group>
  )
}
