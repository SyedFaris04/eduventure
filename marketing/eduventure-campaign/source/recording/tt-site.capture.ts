import { expect, test, type Page } from '@playwright/test'
import { COPY } from '../../../../site/copy'
import { T } from './ms'
import { shot } from './recorder'

// TikTok series, how to start: the LIVE website (what a viewer opens from the link), in Malay, on a phone-shaped
// window: the hero, a scroll through the page, "Play now" into the live game up to its first question, and the
// Android download. Nothing is downloaded or installed here.

const SITE = 'https://syedfaris04.github.io/eduventure/'
const t = COPY.ms

async function smoothScroll(page: Page, px: number, ms: number) {
  await page.evaluate(
    ([dy, dur]) =>
      new Promise<void>((done) => {
        const y0 = scrollY
        const t0 = performance.now()
        const step = () => {
          const k = Math.min(1, (performance.now() - t0) / dur)
          scrollTo(0, y0 + dy * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2))
          if (k < 1) requestAnimationFrame(step)
          else done()
        }
        requestAnimationFrame(step)
      }),
    [px, ms] as const,
  )
}

test('tt site: the website, Play now, and the Android download', async ({ page }) => {
  test.setTimeout(600_000)
  await page.goto(SITE)
  await page.waitForTimeout(6000) // the 3D hero loads
  await shot(page, 'tt-site-hero', async () => {
    await page.mouse.move(120, 300)
    await page.mouse.move(420, 600, { steps: 60 })
    await page.waitForTimeout(2500)
  })
  await shot(page, 'tt-site-scroll', async () => {
    await page.waitForTimeout(400)
    await smoothScroll(page, 3200, 9000)
    await page.waitForTimeout(600)
  })

  // The Android download section: the real APK button (not pressed).
  const apk = page.getByRole('link', { name: t.download.android.button }).first()
  await apk.scrollIntoViewIfNeeded()
  await page.evaluate(() => scrollBy(0, -260))
  await page.waitForTimeout(1500)
  await shot(page, 'tt-site-apk', async () => {
    await page.waitForTimeout(800)
    const box = (await apk.boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 30 })
    await page.waitForTimeout(3500)
  })

  // Play now → the live game → Start your adventure → the first question of sign-up.
  await page.goto(SITE)
  await page.waitForTimeout(5000)
  await shot(page, 'tt-site-play', async () => {
    await page.waitForTimeout(1200)
    const play = page.getByRole('link', { name: t.hero.play }).first()
    const box = (await play.boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 25 })
    await page.waitForTimeout(500)
    await play.click()
    await expect(page).toHaveURL(/\/eduventure\/play\//)
    // The loading screen waits at 100% for a tap (sound needs one, a browser rule).
    const tap = page.getByRole('button', { name: new RegExp(T('loading.tapToStart')) })
    await expect(tap).toBeVisible({ timeout: 60_000 })
    await page.waitForTimeout(1500)
    await tap.click()
    await expect(page.getByRole('button', { name: new RegExp(T('welcome.start')) })).toBeVisible({ timeout: 60_000 })
    await page.waitForTimeout(2500)
    await page.getByRole('button', { name: new RegExp(T('welcome.start')) }).click()
    await expect(page.getByLabel(T('auth.birthYear'))).toBeVisible({ timeout: 30_000 })
    await page.waitForTimeout(2500)
  })
})
