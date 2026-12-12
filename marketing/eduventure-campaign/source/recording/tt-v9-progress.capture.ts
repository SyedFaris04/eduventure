import { expect, test } from '@playwright/test'
import { glide, setCamera } from './camera'
import { enterWorldMs, newPlayerMs, T } from './ms'
import { battle, CLASSIC, elder, PLAY, world } from './play'
import { shot } from './recorder'

// TikTok video 9 (from beginner to legend): one new player's real first steps. Tok Rowan's first story quest (talk,
// calm one monster, report back) pays 30 XP, 20 gold and the Leaf Crown (story_quests 'gh_arrival'), which brings
// the first level-up (or a later battle does); the crown goes on in the shop; the journal shows the achievements earned on the way.

test('tt v9: from beginner to legend', async ({ page }) => {
  test.setTimeout(1_800_000)
  await newPlayerMs(page, 'Aina', { looks: 6 })
  await enterWorldMs(page)
  await world(page, 'greenhaven')

  await elder(page, 'tt-v9-quest') // the quest appears in the tracker
  await battle(page, 'tt-v9-battle-1', { levelUpAs: 'tt-v9-levelup' })
  await setCamera(page, CLASSIC)
  await elder(page, 'tt-v9-report') // the quest completes
  const reward = page.getByRole('dialog', { name: T('story.complete') })
  await expect(reward).toBeVisible({ timeout: 15_000 })
  await shot(page, 'tt-v9-reward', async () => {
    await page.waitForTimeout(3500)
    await reward.getByRole('button', { name: T('story.onward') }).click()
    await page.waitForTimeout(800)
  })
  await setCamera(page, PLAY)
  for (let i = 2; i <= 3; i++) await battle(page, `tt-v9-battle-${i}`, { levelUpAs: 'tt-v9-levelup' })

  // The reward goes on: the shop lists what the hero owns with a Wear button.
  await page.goto('/shop')
  const crown = T('character.opt.leaf_crown')
  await expect(page.getByRole('button', { name: T('shop.wearItem', { item: crown }) })).toBeVisible({ timeout: 30_000 })
  await page.waitForTimeout(1500)
  await shot(page, 'tt-v9-wear', async () => {
    await page.waitForTimeout(1500)
    await page.getByRole('button', { name: T('shop.wearItem', { item: crown }) }).click()
    await expect(page.getByText(T('shop.wearing')).first()).toBeVisible()
    await page.waitForTimeout(2500)
  })

  await page.goto('/journal')
  await page.getByRole('tab', { name: T('journal.achievements') }).click()
  await page.waitForTimeout(2000)
  await shot(page, 'tt-v9-journal', async () => {
    await page.waitForTimeout(2500)
    for (let i = 0; i < 6; i++) {
      await page.mouse.wheel(0, 110)
      await page.waitForTimeout(300)
    }
    await page.waitForTimeout(1500)
  })

  // The hero, crowned, from close by.
  await world(page, 'greenhaven')
  // A few steps toward the camera, so the hero faces it and the crown shows from the front.
  await page.keyboard.down('ArrowDown')
  await page.waitForTimeout(450)
  await page.keyboard.up('ArrowDown')
  await page.waitForTimeout(800)
  await shot(page, 'tt-v9-hero', () => glide(page, { tilt: 40, distance: 15, yaw: 0 }, { tilt: 26, distance: 9, yaw: 50 }, 6000))
})
