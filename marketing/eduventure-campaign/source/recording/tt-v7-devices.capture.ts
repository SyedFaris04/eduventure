import { test, type Page } from '@playwright/test'
import { setCamera, walk } from './camera'
import { enterWorldMs, newPlayerMs, T } from './ms'
import { battle, world } from './play'
import { shot } from './recorder'

// TikTok video 7 (your adventure, anywhere): the same game on a computer (keyboard) and on a phone held sideways
// (decision #46): the joystick, then the Settings choice "tap the ground to walk". Each device plays its own new
// guest: the video never claims progress moves between devices.

// Like a phone's "show taps" developer option: a soft circle where the finger is, so viewers see the touch.
const SHOW_TOUCHES = () => {
  addEventListener('DOMContentLoaded', () => {
    const dot = document.createElement('div')
    dot.style.cssText = 'position:fixed;z-index:99999;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid rgba(255,255,255,.9);box-shadow:0 0 12px rgba(0,0,0,.35);pointer-events:none;display:none'
    document.body.appendChild(dot)
    const at = (e: PointerEvent) => Object.assign(dot.style, { left: `${e.clientX}px`, top: `${e.clientY}px` })
    addEventListener('pointerdown', (e) => (at(e), (dot.style.display = 'block')), true)
    addEventListener('pointermove', (e) => e.buttons && at(e), true)
    addEventListener('pointerup', () => setTimeout(() => (dot.style.display = 'none'), 450), true)
  })
}

test.describe('computer', () => {
  test.use({ viewport: { width: 1280, height: 720 } })
  test('tt v7: on a computer', async ({ page }) => {
    test.setTimeout(900_000)
    await newPlayerMs(page, 'Aina', { looks: 3 })
    await enterWorldMs(page)
    await world(page, 'greenhaven')
    for (let i = 0; i < 3; i++) await page.getByRole('button', { name: T('tutorial.gotIt'), exact: true }).click({ timeout: 2500 }).catch(() => undefined)
    await setCamera(page, { tilt: 46, distance: 20, yaw: 0 })
    await page.waitForTimeout(1500)
    await shot(page, 'tt-v7-desktop-walk', () => walk(page, [['ArrowUp', 1800], ['ArrowRight', 1600], ['ArrowUp', 1400], ['ArrowLeft', 1200]]))
    await battle(page, 'tt-v7-desktop-battle', { levelUpAs: 'tt-v7-levelup' }) // keeps the first series' tt-levelup clip
  })
})

test.describe('phone', () => {
  test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  const tips = async (page: Page) => {
    for (let i = 0; i < 3; i++) await page.getByRole('button', { name: T('tutorial.gotIt'), exact: true }).click({ timeout: 2500 }).catch(() => undefined)
  }
  const ready = async (page: Page) => {
    await page.goto('/world?weather=leaves') // Greenhaven's own autumn leaves
    await page.waitForFunction(() => ((window as unknown as { __game?: { getState: () => { player: { x: number } } } }).__game?.getState().player.x ?? 0) > 0, null, { timeout: 60_000 })
    await page.waitForTimeout(2500)
    await tips(page)
  }

  test('tt v7: on a phone', async ({ page }) => {
    test.setTimeout(900_000)
    await page.addInitScript(SHOW_TOUCHES)
    await newPlayerMs(page, 'Aina', { looks: 4 })
    await page.evaluate(() => localStorage.removeItem('eduventure.camera')) // a phone's own closer camera
    await enterWorldMs(page)
    await ready(page)

    // The joystick (a touch screen's default): it appears under the thumb, anywhere in the lower-left.
    await shot(page, 'tt-v7-joystick', async () => {
      await page.waitForTimeout(600)
      const push = async (dx: number, dy: number, ms: number) => {
        for (let k = 1; k <= 6; k++) await page.mouse.move(150 + (dx * k) / 6, 290 + (dy * k) / 6)
        await page.waitForTimeout(ms)
      }
      await page.mouse.move(150, 290)
      await page.mouse.down()
      await push(0, -55, 1600)
      await push(55, -20, 1400)
      await push(-50, -30, 1400)
      await page.mouse.up()
      await page.waitForTimeout(800)
    })

    // Settings, "tap the ground to walk" (stored on the device), then walking by tapping.
    await page.evaluate(() => localStorage.setItem('eduventure.move', JSON.stringify('tap')))
    await ready(page)
    await shot(page, 'tt-v7-tap', async () => {
      await page.waitForTimeout(600)
      for (const [x, y] of [[560, 170], [300, 150], [430, 260]]) {
        await page.mouse.click(x, y)
        await page.waitForTimeout(2200)
      }
    })
  })
})
