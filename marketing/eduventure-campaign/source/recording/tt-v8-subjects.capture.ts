import { expect, test, type Page } from '@playwright/test'
import { enterWorldMs, newPlayerMs, T } from './ms'
import { battle, lessonOf, world, type Step } from './play'
import { shot } from './recorder'

// TikTok video 8 (every subject is an adventure): a lifelong learner picks Bahasa Melayu and General Knowledge when
// signing up, so Greenhaven's monsters ask those (the battle question picker uses the player's own subjects there),
// then Language Hall lessons in Japanese, Mandarin and Arabic, and a Python lesson that runs real code. Maths,
// science and English battles come from the first series' clips.

async function lesson(page: Page, place: '/hall' | '/academy', course: RegExp, file: string, name: string, steps: number) {
  await page.goto(place)
  await page.getByRole('link', { name: course }).first().click()
  await page.getByRole('link', { name: /^1\.1 / }).click()
  const all: Step[] = lessonOf(file)
  await expect(page.getByText(all[0].text, { exact: true }).first()).toBeVisible({ timeout: 30_000 })
  await page.waitForTimeout(1200)
  await shot(page, name, async () => {
    for (const s of all.slice(0, steps)) {
      await expect(page.getByText(s.text, { exact: true }).first()).toBeVisible({ timeout: 30_000 })
      await page.waitForTimeout(1700)
      if (s.kind === 'learn') {
        await page.getByRole('button', { name: T('academy.run') }).click()
        await expect(page.getByText(T('academy.running'))).toBeHidden({ timeout: 60_000 }) // Python loads the first time
      } else if (s.options && s.answer) await page.getByRole('button', { name: s.options.find((o) => o.id === s.answer)!.text, exact: true }).click()
      await page.waitForTimeout(1800)
      await page.getByRole('button', { name: T('academy.continue') }).click()
    }
    await page.waitForTimeout(800)
  })
}

test('tt v8: every subject', async ({ page }) => {
  test.setTimeout(1_800_000)
  await newPlayerMs(page, 'Aina', {
    looks: 5,
    level: 'lifelong',
    pickSubjects: () =>
      shot(page, 'tt-v8-pick', async () => {
        await page.waitForTimeout(1500)
        for (const s of [/^Bahasa Melayu$/, /^(General Knowledge|Pengetahuan Am)$/]) {
          await page.getByRole('button', { name: s }).click()
          await page.waitForTimeout(1100)
        }
        await page.waitForTimeout(1200)
      }),
  })
  await enterWorldMs(page)
  await world(page, 'greenhaven')
  for (let i = 1; i <= 3; i++) await battle(page, `tt-v8-battle-${i}`, { levelUpAs: 'tt-v8-levelup' })

  await lesson(page, '/hall', /Jepun|Japanese/, 'japanese-basics.json', 'tt-v8-japanese', 3)
  await lesson(page, '/hall', /Mandarin|Cina/, 'mandarin-basics.json', 'tt-v8-mandarin', 2)
  await lesson(page, '/hall', /Arab/, 'arabic-basics.json', 'tt-v8-arabic', 2)
  await lesson(page, '/academy', /Python/, 'python-basics.json', 'tt-v8-python', 2)
})
