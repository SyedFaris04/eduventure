import { expect, test } from '@playwright/test'
import { enterWorld, newPlayer } from './helpers'

test('two players see each other, wave, and a hidden player is not seen', async ({ browser }) => {
  const a = await (await browser.newContext()).newPage()
  const b = await (await browser.newContext()).newPage()
  await newPlayer(a, { year: '2000', name: 'Alpha Rider' })
  await newPlayer(b, { year: '2000', name: 'Beta Rider' })
  await enterWorld(a)
  await enterWorld(b)

  // Each sees the other's name tag over their hero.
  await expect(a.getByRole('button', { name: 'Beta Rider: options' })).toBeVisible({ timeout: 45_000 })
  await expect(b.getByRole('button', { name: 'Alpha Rider: options' })).toBeVisible()

  // The emote button only shows while connected, so only this test sees it: on a phone held sideways (and on a
  // desktop), it stays clear of the map and the buttons beside it.
  for (const size of [{ width: 740, height: 360 }, { width: 1280, height: 720 }]) {
    await b.setViewportSize(size)
    const emote = (await b.getByRole('button', { name: 'Emotes' }).boundingBox())!
    for (const [role, name] of [['button', 'Enlarge map'], ['link', 'Back to Home'], ['button', 'Settings'], ['link', 'My pet']] as const) {
      const o = (await b.getByRole(role, { name, exact: true }).boundingBox())!
      const overlap = emote.x < o.x + o.width && o.x < emote.x + emote.width && emote.y < o.y + o.height && o.y < emote.y + emote.height
      expect(overlap, `emote button overlaps "${name}" at ${size.width}×${size.height}`).toBe(false)
    }
  }

  // B waves; A sees the bubble over B.
  await b.getByRole('button', { name: 'Emotes' }).click()
  await b.getByRole('button', { name: 'Wave' }).click()
  await expect(a.getByRole('status', { name: 'Wave' })).toBeVisible()
  await a.screenshot({ path: 'test-results/multiplayer-a.png' })

  // B hides from other players: A no longer sees B.
  await b.getByRole('button', { name: 'Settings' }).click()
  await b.getByRole('checkbox', { name: 'Let other players see me' }).uncheck()
  await expect(a.getByRole('button', { name: 'Beta Rider: options' })).toHaveCount(0, { timeout: 15_000 })
})
