import { expect, test } from '@playwright/test'
import { answerRight, enterWorldMs, newPlayerMs, state, T } from './ms'
import { shot } from './recorder'

// TikTok series, the real phone experience: the game held sideways (decision #46), in Malay, touch controls on
// screen, walking and a battle question.
test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })

test('tt phone, sideways', async ({ page }) => {
  test.setTimeout(900_000)
  await newPlayerMs(page, 'Aina', { looks: 2 })
  await page.evaluate(() => {
    localStorage.removeItem('eduventure.camera') // a phone's own closer camera
    localStorage.setItem('eduventure.move', JSON.stringify('tap')) // the Settings choice "tap the ground to walk"
  })
  await enterWorldMs(page)
  await page.goto('/world?weather=leaves') // Greenhaven's own autumn leaves, not its rain spell
  await page.waitForFunction(() => ((window as unknown as { __game?: { getState: () => { player: { x: number } } } }).__game?.getState().player.x ?? 0) > 0, null, { timeout: 60_000 })
  await page.waitForTimeout(2500)
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: T('tutorial.gotIt'), exact: true }).click({ timeout: 2500 }).catch(() => undefined)
  await shot(page, 'tt-phone-world', async () => {
    await page.keyboard.down('ArrowUp')
    await page.waitForTimeout(1800)
    await page.keyboard.up('ArrowUp')
    await page.keyboard.down('ArrowLeft')
    await page.waitForTimeout(1500)
    await page.keyboard.up('ArrowLeft')
    await page.waitForTimeout(500)
  })
  for (let i = 0; i < 14 && (await state(page)).prompt?.kind !== 'monster'; i++) {
    const s = await state(page)
    const m = [...s.monsters].sort((a, b) => Math.hypot(a.x - s.player.x, a.y - s.player.y) - Math.hypot(b.x - s.player.x, b.y - s.player.y))[0]
    const pt = await page.evaluate((p) => (window as unknown as { __world: { screenOf: (q: { x: number; y: number }) => { x: number; y: number } } }).__world.screenOf(p), m)
    await page.mouse.click(Math.max(220, Math.min(600, pt.x)), Math.max(110, Math.min(300, pt.y)))
    await page.waitForFunction(() => (window as unknown as { __game: { getState: () => { prompt: { kind: string } | null } } }).__game.getState().prompt?.kind === 'monster', null, { timeout: 8000 }).catch(() => undefined)
  }
  await shot(page, 'tt-phone-battle', async () => {
    await page.waitForTimeout(500)
    await page.keyboard.press('e')
    await expect(page.getByRole('dialog', { name: new RegExp(T('battle.title', { name: '' }).trim()) })).toBeVisible()
    for (let i = 0; i < 2; i++) {
      await page.waitForTimeout(1600)
      await answerRight(page)
      await page.waitForTimeout(1500)
      const cont = page.getByRole('button', { name: T('battle.continue') })
      if (await cont.count()) await cont.click()
    }
    await page.waitForTimeout(1000)
  })
})
