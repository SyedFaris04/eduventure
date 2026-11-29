/**
 * The defeat cutscene (decisions #53, #74): when the last right answer wins a battle the panel steps aside and the
 * camera swoops in low while power gathers on the hero; the hero swings a glowing arc, the world freezes for a beat on
 * the blow (a hit-stop), the camera punches in and shakes, a pillar of light and shockwaves burst from the monster,
 * and VICTORY slams in; then the rewards. Times in milliseconds from the win. Pure, so the timeline is unit-tested.
 */
export const FINISHER = { attackAt: 550, impactAt: 800, freezeMs: 140, bannerAt: 1050, cheerAt: 1800, duration: 3000 }

const CLOSE = { distance: 6.5, tilt: 24 }
const SWOOP_MS = 550
const SHAKE_MS = 420
const PUNCH = { depth: 1.4, ms: 450 }
const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const easeOut = (k: number) => 1 - (1 - k) ** 3

type Point = { x: number; y: number }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/**
 * Where the camera sits t ms into the cutscene: from the player's own view (`yaw`, radians) to a low close-up from the
 * side of the hero→monster line (a little behind the hero), on the side nearer the player's view, then a slow orbit
 * toward fully side-on.
 */
export function finisherCamera(t: number, view: { distance: number; tilt: number }, yaw: number, hero: Point, foe: Point) {
  const blend = easeOut(clamp01(t / SWOOP_MS))
  const shakeT = (t - FINISHER.impactAt) / SHAKE_MS
  const line = facingToward(hero, foe)
  const side = Math.sign(wrap(yaw - line)) || 1
  const orbit = 0.35 * clamp01(t / FINISHER.duration)
  const goal = line + side * (Math.PI / 2 + 0.5 - orbit)
  // On the blow the camera lunges in, then eases back out.
  const p = (t - FINISHER.impactAt) / PUNCH.ms
  const punch = p >= 0 && p < 1 ? PUNCH.depth * (p < 0.2 ? easeOut(p / 0.2) : (1 - (p - 0.2) / 0.8) ** 2) : 0
  return {
    blend,
    distance: view.distance + (CLOSE.distance - view.distance) * blend - punch,
    tilt: view.tilt + (CLOSE.tilt - view.tilt) * blend,
    yaw: yaw + wrap(goal - yaw) * blend,
    shake: shakeT >= 0 && shakeT < 1 ? 1 - shakeT : 0,
  }
}

/** One of `n` motes of power spiralling in to the hero before the swing: its offset round the hero and height. */
export function chargeMote(i: number, n: number, t: number) {
  const k = clamp01(t / FINISHER.attackAt)
  const angle = (i / n) * Math.PI * 2 + k * Math.PI * 3
  const r = 1.7 * (1 - easeOut(k))
  return { x: Math.sin(angle) * r, z: Math.cos(angle) * r, y: 0.4 + (i % 3) * 0.35 + k * 0.4, angle, visible: k < 1, size: 0.6 + k * 0.6 }
}

/** The glowing arc of the swing: how far round it has swept (radians) and how bright it is. */
export function slashArc(t: number) {
  const k = (t - FINISHER.attackAt) / (FINISHER.impactAt - FINISHER.attackAt)
  if (k < 0) return { sweep: 0, opacity: 0 }
  const fade = clamp01((t - FINISHER.impactAt) / 300)
  return { sweep: Math.PI * 1.2 * easeOut(clamp01(k)), opacity: 0.95 * (1 - fade) }
}

/** The pillar of light from the defeated monster, `age` seconds after the blow: it thins and fades. */
export function pillar(age: number) {
  const k = clamp01(age / 0.9)
  return { width: 1 - 0.8 * easeOut(k), opacity: age < 0 ? 0 : 0.6 * (1 - k) }
}

/** The heading that faces `to` from `from` (grid x → world x, grid y → world z, as the sim uses). */
export const facingToward = (from: Point, to: Point) => Math.atan2(to.x - from.x, to.y - from.y)

/** Set by the world each frame of the cutscene (startedAt -1 otherwise), read by its 3D effects. */
export const finisherFx = { startedAt: -1, hx: 0, hz: 0, fx: 0, fz: 0 }

/** Set by the world when the blow lands, read by the sparkle burst (one at a time). */
export const defeatBurst = { at: -1, x: 0, z: 0 }
