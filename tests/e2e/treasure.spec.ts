import { expect, test } from '@playwright/test'
import { newPlayer, promptIs } from './helpers'

type PlaceStore = { setState: (s: object) => void }

// A hidden chest in a Greenhaven corner (decision #71): open it once for a small reward; it then stays open.
test('a hidden treasure chest opens once, for a small reward from the server', async ({ page }) => {
  test.setTimeout(180_000)
  await newPlayer(page)
  // Start beside the chest in the north-west corner (1, 1), the way the Academy door returns players to a spot.
  await page.evaluate(() => (window as unknown as { __place: PlaceStore }).__place.setState({ resumeAt: { x: 2, y: 1 } }))
  await page.getByRole('link', { name: /Enter the World/ }).click()
  await promptIs(page, 'chest')
  await expect(page.getByRole('button', { name: /Open the chest/ })).toBeVisible()
  await page.keyboard.press('e')
  await expect(page.getByRole('status').filter({ hasText: 'Treasure!' })).toContainText('+20 gold, +10 XP')
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/chest-open.png` })
  // Opened, it offers nothing more (the tree beside it may still be chopped).
  await expect.poll(async () => (await page.evaluate(() => (window as unknown as { __game: { getState: () => { prompt: { kind: string } | null } } }).__game.getState().prompt?.kind))).not.toBe('chest')
})
