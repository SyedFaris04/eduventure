import { expect, test } from '@playwright/test'

import { answerCorrectly, answerWrongly, clickGrid, enterWorld, newPlayer, state, type GameState } from './helpers'

test('the first quest: walk, meet the Elder, win a battle, collect the reward; Home shows the server totals after a reload', async ({ page }) => {
  test.setTimeout(480_000) // software 3D on a slow PC: the whole quest took just over 4 minutes
  await newPlayer(page)
  await enterWorld(page)
  // The story starts at once: the quest card says where to go, and a gold marker floats over Elder Rowan.
  const tracker = page.getByRole('button', { name: /Open the quest list/ })
  await expect(tracker).toContainText('A Guardian Arrives')
  await expect(tracker).toContainText('Go and see Elder Rowan')
  await expect(page.getByRole('status').filter({ hasText: 'W A S D' })).toBeVisible()

  const start = (await state(page)).player
  await page.keyboard.down('ArrowUp')
  await page.waitForFunction((y) => (window as unknown as { __game: { getState: () => GameState } }).__game.getState().player.y < y - 0.5, start.y, { timeout: 20_000 })
  await page.keyboard.up('ArrowUp')

  // Elder Rowan stands at tile (12, 29). The camera eases after the hero, so let it settle before tapping.
  for (let i = 0; i < 4 && (await state(page)).prompt?.kind !== 'npc'; i++) {
    await page.waitForTimeout(1500)
    await clickGrid(page, { x: 12.5, y: 29.5 })
    await page.waitForFunction(() => (window as unknown as { __game: { getState: () => GameState } }).__game.getState().prompt?.kind === 'npc', null, { timeout: 30_000 }).catch(() => undefined)
  }
  await expect(page.getByRole('button', { name: /Talk to Elder Rowan/ })).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: 'Press E, or click the gold button, to talk.' })).toBeVisible()
  await page.getByRole('button', { name: /Talk to Elder Rowan/ }).click()
  // A new player hears the story (three pages) instead of the everyday greeting.
  await expect(page.getByRole('dialog', { name: 'Elder Rowan' })).toContainText("You've come just in time")
  for (let i = 0; i < 3; i++) await page.getByRole('dialog', { name: 'Elder Rowan' }).getByRole('button', { name: /Next|Close/ }).first().click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(tracker).toContainText('Calm confused monsters in Greenhaven Kampung: 0/1')
  // The walk to the Elder taught walking, and talking is done: the camera tip is next.
  await expect(page.getByRole('status').filter({ hasText: 'Hold the right mouse button' })).toBeVisible()

  // Walk to the nearest Sproutling and battle it.
  for (let i = 0; i < 12 && (await state(page)).prompt?.kind !== 'monster'; i++) {
    const s = await state(page)
    const m = s.monsters.filter((x) => x.kind === 'sproutling').sort((a, b) => Math.hypot(a.x - s.player.x, a.y - s.player.y) - Math.hypot(b.x - s.player.x, b.y - s.player.y))[0]
    await clickGrid(page, m)
    await page.waitForFunction(() => (window as unknown as { __game: { getState: () => GameState } }).__game.getState().prompt?.kind === 'monster', null, { timeout: 25_000 }).catch(() => undefined)
  }
  await page.keyboard.press('e')
  const battle = page.getByRole('dialog', { name: /Battle with Sproutling/ })
  await expect(battle).toBeVisible()
  // One mistake first: the "Why not?" card explains it and promises it will come back.
  let missed = false
  // The defeat cutscene is short, so note it in the page the moment it starts rather than hoping to catch it on screen.
  type Seen = { __game: { subscribe: (f: (s: { finisher: { name: string } | null }) => void) => void }; __finisher?: string }
  await page.evaluate(() => (window as unknown as Seen).__game.subscribe((s) => s.finisher && ((window as unknown as Seen).__finisher = s.finisher.name)))
  const won = async () => (await page.getByRole('button', { name: 'Back to the village' }).count()) > 0 || Boolean(await page.evaluate(() => (window as unknown as Seen).__finisher))
  for (let i = 0; i < 12 && !(await won()); i++) {
    if (missed || !(missed = await answerWrongly(page))) await answerCorrectly(page)
    if (await page.getByRole('button', { name: 'Continue' }).count()) await page.getByRole('button', { name: 'Continue' }).click()
  }
  expect(missed).toBe(true)
  // The defeat cutscene plays on the world, then the rewards come back.
  await page.waitForFunction(() => (window as unknown as Seen).__finisher === 'Sproutling')
  await expect(battle).toContainText('Victory!')
  // The learning summary: how the battle went, and one next step that can be set as the focus without leaving.
  await expect(battle).toContainText(/\d+ of \d+ right/)
  await expect(battle.getByText('Next for you')).toBeVisible()
  await battle.getByRole('button', { name: /Focus on this/ }).click()
  await expect(battle.getByText(/^Focus: /)).toBeVisible()
  await page.getByRole('button', { name: 'Back to the village' }).click()

  // The server saw the win; going back to the Elder finishes the quest and pays the reward, Leaf Crown included.
  await expect(tracker).toContainText('Go and see Elder Rowan')
  for (let i = 0; i < 8 && (await state(page)).prompt?.kind !== 'npc'; i++) {
    await clickGrid(page, { x: 12.5, y: 29.5 })
    await page.waitForFunction(() => (window as unknown as { __game: { getState: () => GameState } }).__game.getState().prompt?.kind === 'npc', null, { timeout: 25_000 }).catch(() => undefined)
  }
  await page.keyboard.press('e')
  await expect(page.getByRole('dialog', { name: 'Elder Rowan' })).toContainText('You did it!')
  for (let i = 0; i < 2; i++) await page.getByRole('dialog', { name: 'Elder Rowan' }).getByRole('button', { name: /Next|Close/ }).first().click()
  const reward = page.getByRole('dialog', { name: 'Quest complete!' })
  await expect(reward).toContainText('+30 XP')
  await expect(reward).toContainText('New item: Leaf Crown')
  await expect(reward).toContainText("Next: Nori's Missing Supplies")
  // The server records the first achievement and the world celebrates it (once).
  await expect(page.getByRole('status').filter({ hasText: 'Achievement unlocked!' })).toContainText('First Adventure')
  await reward.getByRole('button', { name: 'Continue' }).click()
  await expect(tracker).toContainText('Go and see Nori')

  // Home reads totals from the server; a reload must show the same.
  await page.goto('/home')
  const stat = (label: string) => page.locator('dt', { hasText: label }).locator('xpath=following-sibling::dd')
  await expect(stat('XP')).toHaveText(/^\d+$/) // wait for the server numbers, not the "–" placeholder
  await expect(stat('Gold')).toHaveText(/^\d+$/)
  const xp = Number(await stat('XP').innerText())
  const gold = Number(await stat('Gold').innerText())
  expect(xp).toBeGreaterThanOrEqual(20 + 3 * 5) // defeat bonus + at least three correct answers
  expect(gold).toBeGreaterThanOrEqual(8)
  await page.reload()
  await expect(stat('XP')).toHaveText(String(xp))
  await expect(stat('Gold')).toHaveText(String(gold))

  // The shop shows the same gold, and an item you cannot afford says how much more you need.
  await page.getByRole('link', { name: 'Shop', exact: true }).click()
  await expect(page).toHaveURL(/\/shop$/)
  await expect(page.getByText(`${gold} gold`, { exact: true })).toBeVisible()
  const crown = page.getByTestId('item-leaf_crown')
  await expect(crown.getByRole('img', { name: /wearing the Leaf Crown/ })).toBeVisible()
  await expect(crown.getByRole('button', { name: 'Wear Leaf Crown' })).toBeVisible() // the first quest's reward
  const coat = page.getByTestId('item-scholar_coat')
  if (gold < 120) {
    await expect(coat.getByRole('button', { name: /Buy/ })).toBeDisabled()
    await expect(coat).toContainText(`${120 - gold} more gold needed`)
  }
})

test.describe('phone (plays sideways, decision #46)', () => {
  test.use({ viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true })

  test('held upright it asks to turn; sideways the controls fit without overlap or horizontal scroll', async ({ page }) => {
    test.setTimeout(180_000)
    await newPlayer(page)
    await enterWorld(page)
    await page.setViewportSize({ width: 360, height: 740 })
    await expect(page.getByRole('alertdialog', { name: 'Turn your phone sideways' })).toBeVisible()
    await page.setViewportSize({ width: 740, height: 360 })
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
    await page.waitForTimeout(400)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(740)
    const hud = (await page.getByRole('region', { name: 'Your hero' }).boundingBox())!
    const pad = (await page.getByTestId('stick-pad').boundingBox())!
    const overlap = hud.x < pad.x + pad.width && pad.x < hud.x + hud.width && hud.y < pad.y + pad.height && pad.y < hud.y + hud.height
    expect(overlap).toBe(false)
    expect(pad.y + pad.height).toBeLessThanOrEqual(360)
    // A new player's first tip (touch controls on a phone) sits clear of the hero card and the round buttons.
    const tipBox = page.getByRole('status').filter({ has: page.getByRole('button', { name: 'Skip tips' }) })
    await expect(tipBox).toContainText('bottom-left corner')
    const tip = (await tipBox.boundingBox())!
    const home = (await page.getByRole('link', { name: 'Home' }).boundingBox())!
    const apart = (a: typeof tip, b: typeof tip) => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y
    expect(apart(tip, hud)).toBe(true)
    expect(apart(tip, home)).toBe(true)
  })
})
