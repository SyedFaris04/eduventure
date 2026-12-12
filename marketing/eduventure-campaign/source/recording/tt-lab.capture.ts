import { test, type Page } from '@playwright/test'
import { glide, setCamera, walk, type Cam } from './camera'
import { shot } from './recorder'

// TikTok series B-roll: the game's real 3D islands from the development world lab (/dev/world), no interface, with a
// scripted camera. New names (tt-lab-*) so the first campaign's lab clips, and its timings, stay as they were. Each
// island shows a weather from its own cycle (src/world3d/weather.ts), picked with ?weather=.

type Scene = { name: string; query: string; from: Cam; to: Cam; moves?: [string, number][]; ms?: number; settle?: number }

async function scene(page: Page, s: Scene) {
  await page.goto(`/dev/world?${s.query}`)
  await setCamera(page, s.from)
  await page.waitForTimeout(s.settle ?? 4500)
  await shot(page, s.name, async () => {
    await page.waitForTimeout(300)
    await Promise.all([glide(page, s.from, s.to, s.ms ?? 7000), walk(page, s.moves ?? [])])
    await page.waitForTimeout(300)
  })
}

const SCENES: Scene[] = [
  // From high above down to the hero: the world appearing.
  { name: 'tt-lab-dropin', query: 'place=greenhaven&weather=leaves', from: { tilt: 70, distance: 34, yaw: 300 }, to: { tilt: 30, distance: 11, yaw: 345 }, ms: 7000 },
  { name: 'tt-lab-kampung', query: 'place=greenhaven&weather=clear', from: { tilt: 55, distance: 30, yaw: 0 }, to: { tilt: 42, distance: 20, yaw: 75 }, moves: [['ArrowUp', 2500], ['ArrowRight', 2500]], ms: 8000 },
  { name: 'tt-lab-science', query: 'place=science_island&weather=clear', from: { tilt: 50, distance: 26, yaw: 0 }, to: { tilt: 40, distance: 18, yaw: 60 }, moves: [['ArrowUp', 3000], ['ArrowRight', 2500]], ms: 7000 },
  { name: 'tt-lab-maths', query: 'place=mathematics_mountains&weather=snow', from: { tilt: 50, distance: 28, yaw: 200 }, to: { tilt: 40, distance: 18, yaw: 140 }, moves: [['ArrowUp', 3000], ['ArrowLeft', 2500]], ms: 7000 },
  { name: 'tt-lab-tech', query: 'place=technology_city&weather=sparks', from: { tilt: 50, distance: 26, yaw: 90 }, to: { tilt: 38, distance: 16, yaw: 150 }, moves: [['ArrowUp', 3000], ['ArrowRight', 2500]], ms: 7000 },
  { name: 'tt-lab-language', query: 'place=language_kingdom&weather=petals', from: { tilt: 50, distance: 26, yaw: 270 }, to: { tilt: 38, distance: 16, yaw: 210 }, moves: [['ArrowUp', 3000], ['ArrowLeft', 2500]], ms: 7000 },
  // Every My island item laid out (real models; a player places these one by one).
  { name: 'tt-lab-showcase', query: 'place=my_island&showcase&at=16,12&weather=clear', from: { tilt: 60, distance: 26, yaw: 330 }, to: { tilt: 44, distance: 17, yaw: 280 }, ms: 8000, settle: 5500 },
]

test('tt lab scenes', async ({ page }) => {
  const only = process.env.ONLY?.split(',')
  for (const s of SCENES) if (!only || only.includes(s.name)) await scene(page, s)
})
