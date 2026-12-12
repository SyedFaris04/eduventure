import { expect, type Page } from '@playwright/test'
import type { Cam } from './camera'
import { state, T } from './ms'
import { nodes, rpc, tapTile } from './play'

// My island helpers (from tt-v6-island): what a few sessions would earn off camera (the 15 treasure chests, materials
// from real Greenhaven nodes through the game's own harvest call) and placing items with the build panel.

export const NEAR: Cam = { tilt: 42, distance: 15, yaw: 0 }
export const BUILD: Cam = { tilt: 55, distance: 24, yaw: 0 } // checked with a probe: every build tile below lands in view
export const CHESTS = [
  ['greenhaven', 1, 1], ['greenhaven', 50, 45], ['greenhaven', 1, 49],
  ['science_island', 8, 4], ['science_island', 58, 53], ['science_island', 1, 55],
  ['mathematics_mountains', 29, 42], ['mathematics_mountains', 58, 1], ['mathematics_mountains', 1, 1],
  ['technology_city', 7, 5], ['technology_city', 58, 53], ['technology_city', 1, 58],
  ['language_kingdom', 4, 1], ['language_kingdom', 58, 53], ['language_kingdom', 1, 58],
] as const
export const FILMED_TREE = { x: 17, y: 6 } // slashed on camera, from (17, 7), so it's left for then

export async function gather(page: Page, kind: string, n: number) {
  const list = nodes('greenhaven', kind).filter((p) => !(p.x === FILMED_TREE.x && p.y === FILMED_TREE.y)).slice(0, n)
  for (const p of list) {
    await page.waitForTimeout(1700) // the server allows one harvest every 1.5 s
    const r = await rpc(page, 'slash_harvest', { p_place: 'greenhaven', p_x: p.x, p_y: p.y })
    if (r.error) console.warn(`harvest ${kind} ${p.x},${p.y}: ${r.error}`)
  }
}

// The workbench and the building panel close with their own buttons (Escape doesn't reach them from the 3D view).
export const closeDialog = (page: Page, name: string, button: string) => page.getByRole('dialog', { name }).getByRole('button', { name: button, exact: true }).click()
export const HOME = { x: 16, y: 26 } // where the hero stands to build: the items sit between the HUD and the build panel
export const near = (page: Page, p: { x: number; y: number }) => state(page).then((s) => Math.hypot(s.player.x - p.x, s.player.y - p.y) < 0.8)
export const panel = (page: Page) => page.getByRole('region', { name: T('island.build') })
export async function place(page: Page, tab: string, item: string, x: number, y: number) {
  await panel(page).getByRole('tab', { name: T(`island.category.${tab}`) }).click()
  await page.waitForTimeout(700)
  await panel(page).getByRole('button', { name: new RegExp(T(`island.item.${item}`)) }).first().click()
  await page.waitForTimeout(900)
  const { pt, h } = await page.evaluate((q) => ({ pt: (window as unknown as { __world: { screenOf: (r: { x: number; y: number }) => { x: number; y: number } } }).__world.screenOf(q), h: innerHeight }), { x: x + 0.5, y: y + 0.5 })
  if (pt.x < 30 || pt.x > 510 || pt.y < 150 || pt.y > h * 0.7) console.warn(`${item} at ${x},${y} is at the screen's edge (${Math.round(pt.x)}, ${Math.round(pt.y)})`)
  await tapTile(page, x, y)
  await expect(panel(page).getByRole('status')).toHaveText(T('island.placed'))
  await page.waitForTimeout(1300)
}
