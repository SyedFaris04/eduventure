import { expect, test, type Page } from '@playwright/test'
import { glide, setCamera, walkTo, type Cam } from './camera'
import { enterWorldMs, newPlayerMs, state, T } from './ms'
import { battle, CLASSIC, nodes, rpc, sailTo, tap, tapTile, world } from './play'
import { shot } from './recorder'

// TikTok video 6 (My island): one new adult player gathers, crafts, sails home, builds and starts a production
// building, all in the real game's Malay interface against the live project.
// Off camera, to save time, the player earns what a few sessions would: the 15 treasure chests (300 gold, 150 XP,
// as tests/rls/production.test.ts does), materials from real Greenhaven nodes through the game's own harvest call (as
// tests/e2e/island.spec.ts does) and three battles. Everything on camera is the game itself.

const NEAR: Cam = { tilt: 42, distance: 15, yaw: 0 }
const BUILD: Cam = { tilt: 55, distance: 24, yaw: 0 } // checked with a probe: every build tile below lands in view
const CHESTS = [
  ['greenhaven', 1, 1], ['greenhaven', 50, 45], ['greenhaven', 1, 49],
  ['science_island', 8, 4], ['science_island', 58, 53], ['science_island', 1, 55],
  ['mathematics_mountains', 29, 42], ['mathematics_mountains', 58, 1], ['mathematics_mountains', 1, 1],
  ['technology_city', 7, 5], ['technology_city', 58, 53], ['technology_city', 1, 58],
  ['language_kingdom', 4, 1], ['language_kingdom', 58, 53], ['language_kingdom', 1, 58],
] as const
const FILMED_TREE = { x: 17, y: 6 } // slashed on camera, from (17, 7), so it's left for then

async function gather(page: Page, kind: string, n: number) {
  const list = nodes('greenhaven', kind).filter((p) => !(p.x === FILMED_TREE.x && p.y === FILMED_TREE.y)).slice(0, n)
  for (const p of list) {
    await page.waitForTimeout(1700) // the server allows one harvest every 1.5 s
    const r = await rpc(page, 'slash_harvest', { p_place: 'greenhaven', p_x: p.x, p_y: p.y })
    if (r.error) console.warn(`harvest ${kind} ${p.x},${p.y}: ${r.error}`)
  }
}

// The workbench and the building panel close with their own buttons (Escape doesn't reach them from the 3D view).
const closeDialog = (page: Page, name: string, button: string) => page.getByRole('dialog', { name }).getByRole('button', { name: button, exact: true }).click()
const HOME = { x: 16, y: 26 } // where the hero stands to build: the items sit between the HUD and the build panel
const near = (page: Page, p: { x: number; y: number }) => state(page).then((s) => Math.hypot(s.player.x - p.x, s.player.y - p.y) < 0.8)
const panel = (page: Page) => page.getByRole('region', { name: T('island.build') })
async function place(page: Page, tab: string, item: string, x: number, y: number) {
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

test('tt v6: my island, from nothing to a production building', async ({ page }) => {
  test.setTimeout(3_000_000)
  await newPlayerMs(page, 'Aina', { looks: 3 })
  await enterWorldMs(page)
  await world(page, 'greenhaven')

  for (const [p_place, p_x, p_y] of CHESTS) await rpc(page, 'open_chest', { p_place, p_x, p_y })
  await gather(page, 'harvest_tree', 30)
  await gather(page, 'harvest_rock', 24)
  await gather(page, 'herb', 16)
  for (let i = 1; i <= 3; i++) await battle(page, `tt-v6-quiet-${i}`, { quiet: true })
  await world(page, 'greenhaven') // the HUD shows the new materials and gold

  // The camp workbench (25, 6): craft a stone axe.
  await setCamera(page, { tilt: 52, distance: 22, yaw: 0 })
  await walkTo(page, { x: 25.5, y: 7.5 }, 'workbench')
  await setCamera(page, NEAR)
  await page.waitForTimeout(1800)
  await shot(page, 'tt-v6-craft', async () => {
    await page.waitForTimeout(600)
    await page.keyboard.press('e')
    const bench = page.getByRole('dialog', { name: T('craft.title') })
    await expect(bench).toBeVisible()
    await page.waitForTimeout(1500)
    await bench.getByRole('button', { name: T('craft.make', { name: T('craft.tool.stone_axe') }) }).click()
    await expect(bench.getByText(T('craft.madeTool', { name: T('craft.tool.stone_axe') }))).toBeVisible()
    await page.waitForTimeout(2500)
  })
  await closeDialog(page, T('craft.title'), T('harvest.done'))

  // A tree, three slashes: with the axe it gives one wood more.
  await setCamera(page, { tilt: 52, distance: 22, yaw: 0 })
  await walkTo(page, { x: FILMED_TREE.x + 0.5, y: FILMED_TREE.y + 1.5 }, 'harvest')
  await setCamera(page, NEAR)
  await page.waitForTimeout(1800)
  await shot(page, 'tt-v6-harvest', async () => {
    await page.waitForTimeout(700)
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('e')
      await page.waitForTimeout(450)
    }
    await page.waitForTimeout(2600)
  })

  // Home to My island by boat, then a few steps inland (the camera follows the hero, so building happens in view).
  await sailTo(page, 'my_island', 'tt-v6-sail')
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: T('tutorial.gotIt'), exact: true }).click({ timeout: 2500 }).catch(() => undefined)
  await setCamera(page, CLASSIC)
  for (let i = 0; i < 6 && !(await near(page, HOME)); i++) {
    await tap(page, { x: HOME.x + 0.5, y: HOME.y + 0.5 })
    await page.waitForTimeout(2500)
  }

  // The build panel: a Pondok, a stone path, a kampung garden, fruit trees, pelita lamps, a wau and a congkak table.
  await page.getByRole('button', { name: T('island.build'), exact: true }).click()
  await expect(panel(page)).toBeVisible()
  await setCamera(page, BUILD)
  await page.waitForTimeout(2000)
  await shot(page, 'tt-v6-house', async () => {
    await page.waitForTimeout(800)
    await place(page, 'house', 'house_pondok', 13, 22)
    await place(page, 'paths', 'path_stones', 14, 24)
    await place(page, 'paths', 'path_stones', 14, 25)
    await page.waitForTimeout(1200)
  })
  await shot(page, 'tt-v6-garden', async () => {
    await page.waitForTimeout(500)
    await place(page, 'garden', 'bunga_raya', 12, 24)
    await place(page, 'garden', 'bush_round', 15, 22)
    await place(page, 'garden', 'sunflower', 12, 25)
    await place(page, 'trees', 'tree_coconut', 11, 23)
    await place(page, 'trees', 'tree_banana', 16, 22)
    await place(page, 'lights', 'pelita', 13, 24)
    await place(page, 'lights', 'pelita', 15, 24)
    await place(page, 'malaysian', 'wau_stand', 16, 24)
    await place(page, 'malaysian', 'congkak_table', 13, 26)
    await page.waitForTimeout(1200)
  })
  await panel(page).getByRole('button', { name: T('island.done') }).click()
  await page.waitForTimeout(1500)

  // The new home, from above, then from close by.
  await shot(page, 'tt-v6-tour', () => glide(page, { tilt: 62, distance: 28, yaw: 330 }, { tilt: 38, distance: 14, yaw: 40 }, 8000))

  // The lumber camp's plot (2, 2): build it with gold, then upgrade it to level 2.
  await setCamera(page, { tilt: 52, distance: 22, yaw: 0 })
  await walkTo(page, { x: 4.5, y: 3.5 }, 'building', 'lumber_camp')
  await setCamera(page, NEAR)
  await page.waitForTimeout(1800)
  await shot(page, 'tt-v6-lumber', async () => {
    await page.waitForTimeout(600)
    await page.keyboard.press('e')
    const dlg = page.getByRole('dialog', { name: T('production.name.lumber_camp') })
    await expect(dlg).toBeVisible()
    await page.waitForTimeout(1800)
    await dlg.getByRole('button', { name: new RegExp(T('production.build', { gold: '\\d+' })) }).click()
    await page.waitForTimeout(2800)
    await dlg.getByRole('button', { name: new RegExp(T('production.upgrade')) }).click()
    await page.waitForTimeout(3000)
  })
  await closeDialog(page, T('production.name.lumber_camp'), T('common.close'))
})
