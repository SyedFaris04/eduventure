import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Float, Sparkles } from '@react-three/drei'
import { Vector3, type Group, type Mesh } from 'three'
import { HeroModel } from '../../src/world3d/hero/HeroModel'
import { buildPet } from '../../src/world3d/pet/buildPet'
import { PET_SPECIES } from '../../src/features/pet/petRules'
import { DEFAULT_APPEARANCE, type Appearance } from '../../src/features/character/appearance'

// The website hero (decision #80): the game's real heroes and pet on a floating island at night, under a glowing
// knowledge crystal. Colours are literal: WebGL materials can't read CSS variables.
const C = { grass: '#4fb35a', grassDark: '#2f7d3f', rock: '#8a76c8', rockDark: '#5e4c99', tower: '#d9d3f2', roof: '#7b4dff', window: '#ffd36b', crystal: '#3ee6ff', leaf: '#2e8a4a', trunk: '#6b4a32', book: ['#e2574c', '#4d7cff', '#2fd38a'] }

// Four of the game's own looks (every value is a free creator option), one wearing a hijab.
const HEROES: { look: Partial<Appearance>; x: number; z: number; turn: number }[] = [
  { look: { hairStyle: 'spiky', hairColour: '#4a2f1d', top: 'vest_blue', bottom: 'trousers_dark', eyes: 'determined', face: 'grin', weapon: 'wooden_sword', backpack: 'explorer' }, x: -1.55, z: 0.9, turn: 0.35 },
  { look: { hairStyle: 'hijab', hairColour: '#e88fb4', skin: '#f7d0ae', top: 'scarf_red', bottom: 'leggings_blue', eyes: 'sparkle', face: 'smile', weapon: 'quill', backpack: 'satchel', body: 'b' }, x: -0.5, z: 1.2, turn: 0.12 },
  { look: { hairStyle: 'ponytail', hairColour: '#2b1d14', skin: '#d9a074', top: 'robe_purple', bottom: 'skirt_red', eyes: 'happy', face: 'cheeky', weapon: 'apprentice_staff', backpack: 'book_bag', body: 'b' }, x: 0.55, z: 1.2, turn: -0.12 },
  { look: { hairStyle: 'short', hairColour: '#2b1d14', skin: '#9c6440', top: 'tunic_green', bottom: 'shorts_brown', accessory: 'glasses', eyes: 'round', face: 'smile', weapon: 'short_bow', backpack: 'scroll_case', body: 'c' }, x: 1.55, z: 0.9, turn: -0.35 },
]

function Tower({ x, z, h }: { x: number; z: number; h: number }) {
  return (
    <group position={[x, 0.15, z]}>
      <mesh position={[0, h / 2, 0]}>
        <cylinderGeometry args={[0.34, 0.4, h, 10]} />
        <meshStandardMaterial color={C.tower} roughness={0.8} />
      </mesh>
      <mesh position={[0, h + 0.38, 0]}>
        <coneGeometry args={[0.48, 0.8, 10]} />
        <meshStandardMaterial color={C.roof} roughness={0.6} />
      </mesh>
      {[0.45, 0.75].map((f) => (
        <mesh key={f} position={[0, h * f, 0.36]}>
          <boxGeometry args={[0.12, 0.2, 0.04]} />
          <meshBasicMaterial color={C.window} />
        </mesh>
      ))}
    </group>
  )
}

function Tree({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return (
    <group position={[x, 0.15, z]} scale={s}>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.06, 0.09, 0.4, 6]} />
        <meshStandardMaterial color={C.trunk} />
      </mesh>
      <mesh position={[0, 0.75, 0]}>
        <coneGeometry args={[0.42, 0.95, 7]} />
        <meshStandardMaterial color={C.leaf} roughness={0.9} />
      </mesh>
    </group>
  )
}

/** The knowledge crystal: turning slowly, lighting the island, with three books circling it. */
function Crystal({ still }: { still: boolean }) {
  const gem = useRef<Mesh>(null)
  const books = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (still) return
    const t = clock.elapsedTime
    if (gem.current) gem.current.rotation.y = t * 0.6
    if (books.current) books.current.rotation.y = -t * 0.35
  })
  return (
    <group position={[0, 3.2, -1.1]}>
      <mesh ref={gem} scale={[0.55, 0.85, 0.55]}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color={C.crystal} emissive={C.crystal} emissiveIntensity={1.4} roughness={0.15} metalness={0.1} />
      </mesh>
      <pointLight color={C.crystal} intensity={14} distance={9} decay={1.6} />
      <group ref={books}>
        {C.book.map((colour, i) => {
          const a = (i / C.book.length) * Math.PI * 2
          return (
            <group key={colour} position={[Math.cos(a) * 1.5, Math.sin(a * 2) * 0.25 - 0.3, Math.sin(a) * 1.5]} rotation={[0.3, -a, 0.2]}>
              <mesh>
                <boxGeometry args={[0.42, 0.08, 0.32]} />
                <meshStandardMaterial color={colour} />
              </mesh>
              <mesh position={[0, 0.005, 0]}>
                <boxGeometry args={[0.38, 0.06, 0.3]} />
                <meshStandardMaterial color="#fff6e3" />
              </mesh>
            </group>
          )
        })}
      </group>
    </group>
  )
}

function Pet() {
  const model = useMemo(() => buildPet(PET_SPECIES[0], 'adult', 'science', {}), [])
  return <primitive object={model} position={[2.45, 0.15, 1.35]} rotation={[0, -0.6, 0]} scale={0.9} />
}

/** Moves the camera a little towards the pointer, so the scene answers a hover without dragging. */
function Parallax({ still }: { still: boolean }) {
  const target = useMemo(() => new Vector3(0, 0.55, 0), [])
  useFrame(({ camera, pointer }, dt) => {
    const k = still ? 1 : Math.min(1, dt * 2)
    camera.position.x += ((still ? 0 : pointer.x * 0.9) - camera.position.x) * k
    camera.position.y += ((still ? 3.4 : 3.4 + pointer.y * 0.5) - camera.position.y) * k
    camera.lookAt(target)
  })
  return null
}

/** Draws at most 30 frames a second: the scene is gentle, and half the frames halves the GPU work on laptops. */
function Thirty() {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    const id = setInterval(() => invalidate(), 1000 / 30)
    return () => clearInterval(id)
  }, [invalidate])
  return null
}

/** The hero scene. `active`: drawn only while on screen. `still`: no movement (used for the still picture). */
export default function NightIsland({ active, still = false }: { active: boolean; still?: boolean }) {
  return (
    <Canvas dpr={[1, 1.5]} frameloop={active ? 'demand' : 'never'} camera={{ position: [0, 3.4, 13], fov: 34 }} gl={{ alpha: true, antialias: true, preserveDrawingBuffer: still }}>
      <hemisphereLight args={['#7f9cff', '#20124a', 1.1]} />
      <directionalLight position={[-4, 7, 6]} intensity={1.9} color="#d6e2ff" />
      <directionalLight position={[5, 3, -4]} intensity={0.9} color="#b07bff" />
      {active && <Thirty />}
      <Parallax still={still} />
      <Float speed={still ? 0 : 1.2} rotationIntensity={0} floatIntensity={still ? 0 : 0.35}>
        <group position={[0, -1.2, 0]}>
          <mesh>
            <cylinderGeometry args={[3.2, 3.1, 0.32, 14]} />
            <meshStandardMaterial color={C.grass} roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.22, 0]}>
            <cylinderGeometry args={[3.12, 2.9, 0.18, 14]} />
            <meshStandardMaterial color={C.grassDark} />
          </mesh>
          <mesh position={[0, -1.6, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[2.95, 2.7, 14]} />
            <meshStandardMaterial color={C.rock} emissive={C.rockDark} emissiveIntensity={0.35} roughness={1} />
          </mesh>
          <mesh position={[0.9, -2.3, 0.6]} rotation={[Math.PI, 0.4, 0]}>
            <coneGeometry args={[0.6, 1.2, 8]} />
            <meshStandardMaterial color={C.rockDark} />
          </mesh>
          <Tower x={-1.25} z={-1.7} h={2.1} />
          <Tower x={1.25} z={-1.7} h={2.5} />
          <Tree x={-2.5} z={-0.6} s={1.1} />
          <Tree x={2.55} z={-0.5} />
          <Tree x={-2.1} z={-1.6} s={0.9} />
          <Crystal still={still} />
          <Suspense fallback={null}>
            {HEROES.map(({ look, x, z, turn }) => (
              <HeroModel key={x} appearance={{ ...DEFAULT_APPEARANCE, ...look }} position={[x, 0.16, z]} rotation={[0, turn, 0]} scale={0.95} reducedMotion={still} />
            ))}
          </Suspense>
          <Pet />
        </group>
      </Float>
      {!still && <Sparkles count={70} scale={[9, 5, 6]} position={[0, 1.2, 0]} size={2.4} speed={0.35} color="#bdf3ff" />}
    </Canvas>
  )
}
