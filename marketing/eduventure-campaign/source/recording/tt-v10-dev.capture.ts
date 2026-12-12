import { expect, test } from '@playwright/test'
import { newPlayerMs, T } from './ms'
import { shot } from './recorder'

// TikTok video 10 (behind the world): today's Home lobby and the game's own feedback form, which the video invites
// early players to use. The form is filled in on camera but never sent (no test message reaches the owner's inbox).

test('tt v10: home and the feedback form', async ({ page }) => {
  test.setTimeout(900_000)
  await newPlayerMs(page, 'Aina', { looks: 4 })
  await page.waitForTimeout(3000)
  await shot(page, 'tt-v10-home', () => page.waitForTimeout(4000))

  await shot(page, 'tt-v10-feedback', async () => {
    await page.waitForTimeout(800)
    // Portrait Home shows the feedback button in its top bar; the landscape phone lobby keeps it under "Lagi".
    const more = page.getByRole('button', { name: T('home.more') })
    if (await more.isVisible()) {
      await more.click()
      await page.waitForTimeout(1200)
    }
    await page.getByRole('button', { name: T('feedback.title') }).first().click()
    const form = page.getByRole('dialog', { name: T('feedback.title') })
    await expect(form).toBeVisible()
    await page.waitForTimeout(1500)
    await form.getByRole('group', { name: T('feedback.what') }).getByRole('button', { name: T('feedback.idea') }).click()
    await page.waitForTimeout(1000)
    await form.getByRole('button', { name: T('feedback.star', { n: 5 }) }).click()
    await page.waitForTimeout(1000)
    await form.getByLabel(T('feedback.pick')).selectOption({ label: T('feedback.presets.f12') })
    await page.waitForTimeout(2500)
    await expect(form.getByRole('button', { name: T('feedback.send') })).toBeEnabled() // ready to send; never pressed
  })
})
