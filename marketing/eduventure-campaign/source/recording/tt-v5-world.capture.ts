import { test, type Page } from '@playwright/test'
import { glide, setCamera, walk, type Cam } from './camera'
import { shot } from './recorder'

// TikTok video 5 (a world that feels alive): the real 3D islands from the world lab (/dev/world), no interface.
// Weather: each island's sky follows a shared clock that changes spell every 6 minutes (src/world3d/weather.ts). The
// weather-change shots set the page's clock to just before a real change on Greenhaven's cycle (clear, leaves, clear,
// rain) and then move it on, so the game's own 3-second fade from sun to rain plays on camera; nothing is drawn in.

const SPELL = 6 * 60_000
const cycle = Math.floor(Date.now() / SPELL / 4) * 4 * SPELL // the start of a Greenhaven cycle
const AT = { clear: cycle + 2 * SPELL + 30_000, rain: cycle + 3 * SPELL + 30_000, clearAgain: cycle + 4 * SPELL + 30_000 }

type Scene = { name: string; query: string; from: Cam; to: Cam; moves?: [string, number][]; ms?: number; settle?: number; clock?: [number, number] }

async function scene(page: Page, s: Scene) {
  if (s.clock) await page.clock.setFixedTime(s.clock[0])
  await page.goto(`/dev/world?${s.query}`)
  await setCamera(page, s.from)
  await page.waitForTimeout(s.settle ?? 4500)
  await shot(page, s.name, async () => {
    await page.waitForTimeout(300)
    const change = s.clock ? page.waitForTimeout(2500).then(() => page.clock.setFixedTime(s.clock![1])) : null
    await Promise.all([glide(page, s.from, s.to, s.ms ?? 7000), walk(page, s.moves ?? []), change])
    await page.waitForTimeout(300)
  })
}

const SCENES: Scene[] = [
  // High above Greenhaven, coming down to the village.
  { name: 'tt-v5-aerial', query: 'place=greenhaven&weather=clear', from: { tilt: 70, distance: 32, yaw: 280 }, to: { tilt: 42, distance: 18, yaw: 350 }, ms: 9000 },
  // Sun to rain on Greenhaven's own cycle (the fade out, then the rain fading in and the sky greying).
  { name: 'tt-v5-rain', query: 'place=greenhaven', clock: [AT.clear, AT.rain], from: { tilt: 48, distance: 22, yaw: 20 }, to: { tilt: 36, distance: 14, yaw: 70 }, moves: [['ArrowUp', 3500], ['ArrowRight', 3000]], ms: 11000 },
  // After the rain: back to sun.
  { name: 'tt-v5-sun', query: 'place=greenhaven', clock: [AT.rain, AT.clearAgain], from: { tilt: 40, distance: 16, yaw: 120 }, to: { tilt: 50, distance: 24, yaw: 170 }, moves: [['ArrowDown', 3000], ['ArrowLeft', 2500]], ms: 10000 },
  // Mist in Science Island's rainforest, and the other islands' own weather.
  { name: 'tt-v5-mist', query: 'place=science_island&weather=mist', from: { tilt: 45, distance: 24, yaw: 300 }, to: { tilt: 34, distance: 14, yaw: 250 }, moves: [['ArrowUp', 3500]], ms: 7000 },
  { name: 'tt-v5-snow', query: 'place=mathematics_mountains&weather=snow', from: { tilt: 60, distance: 30, yaw: 160 }, to: { tilt: 38, distance: 15, yaw: 210 }, moves: [['ArrowUp', 3000]], ms: 7000 },
  { name: 'tt-v5-sparks', query: 'place=technology_city&weather=sparks', from: { tilt: 36, distance: 14, yaw: 200 }, to: { tilt: 55, distance: 28, yaw: 130 }, moves: [['ArrowUp', 3000]], ms: 7000 },
  { name: 'tt-v5-petals', query: 'place=language_kingdom&weather=petals', from: { tilt: 55, distance: 28, yaw: 20 }, to: { tilt: 36, distance: 15, yaw: 330 }, moves: [['ArrowUp', 3000]], ms: 7000 },
  // The Kampung dressed for its festivals (the decorations the game puts up on those dates).
  { name: 'tt-v5-cny', query: 'place=greenhaven&weather=clear&festival=cny', from: { tilt: 45, distance: 20, yaw: 330 }, to: { tilt: 36, distance: 14, yaw: 290 }, moves: [['ArrowUp', 3000]], ms: 6000 },
  { name: 'tt-v5-raya', query: 'place=greenhaven&weather=clear&festival=raya', from: { tilt: 45, distance: 20, yaw: 20 }, to: { tilt: 36, distance: 14, yaw: 60 }, moves: [['ArrowUp', 3000]], ms: 6000 },
  { name: 'tt-v5-deepavali', query: 'place=greenhaven&weather=clear&festival=deepavali', from: { tilt: 45, distance: 20, yaw: 45 }, to: { tilt: 36, distance: 14, yaw: 10 }, moves: [['ArrowUp', 3000]], ms: 6000 },
  { name: 'tt-v5-merdeka', query: 'place=greenhaven&weather=clear&festival=merdeka', from: { tilt: 45, distance: 20, yaw: 300 }, to: { tilt: 36, distance: 14, yaw: 340 }, moves: [['ArrowUp', 3000]], ms: 6000 },
]

test('tt v5: a world that feels alive', async ({ page }) => {
  test.setTimeout(900_000)
  const only = process.env.ONLY?.split(',')
  for (const s of SCENES) if (!only || only.includes(s.name)) await scene(page, s)
})
