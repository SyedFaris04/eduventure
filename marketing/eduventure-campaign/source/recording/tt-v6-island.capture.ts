import { expect, test } from '@playwright/test'
import { glide, setCamera, walkTo } from './camera'
import { BUILD, CHESTS, closeDialog, FILMED_TREE, gather, HOME, near, NEAR, panel, place } from './island'
import { enterWorldMs, newPlayerMs, T } from './ms'
import { battle, CLASSIC, rpc, sailTo, tap, world } from './play'
import { shot } from './recorder'

// TikTok video 6 (My island): one new adult player gathers, crafts, sails home, builds and starts a production
// building, all in the real game's Malay interface against the live project.
// Off camera, to save time, the player earns what a few sessions would: the 15 treasure chests (300 gold, 150 XP,
// as tests/rls/production.test.ts does), materials from real Greenhaven nodes through the game's own harvest call (as
// tests/e2e/island.spec.ts does) and three battles. Everything on camera is the game itself.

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
