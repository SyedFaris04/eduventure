import { expect, test } from '@playwright/test'
import { glide, walk } from './camera'
import { enterWorldMs, newPlayerMs, T } from './ms'
import { battle, elder, lessonOf, level, PLAY, sailTo, world } from './play'
import { shot } from './recorder'

// TikTok series, one new player's first session in the game's Malay interface (local dev server, live Supabase
// project): loading, welcome, the creator, Home, the world, the elder's story, battles on four islands with real
// questions, a level-up, the pet hatching, a coding lesson and an English lesson. Every shot is the real game.

test('tt solo: a first session in Malay', async ({ page }) => {
  test.setTimeout(2_400_000)
  await page.goto('/welcome')
  await page.evaluate(() => localStorage.setItem('eduventure.camera', JSON.stringify({ tilt: 40, distance: 15, fov: 30, yaw: 0 })))

  await shot(page, 'tt-loading', async () => {
    await page.goto('/')
    await page.waitForTimeout(6500)
  })
  await page.goto('/welcome')
  await page.waitForTimeout(2500)
  await shot(page, 'tt-welcome', async () => {
    await page.mouse.move(100, 300)
    await page.mouse.move(440, 520, { steps: 40 })
    await page.waitForTimeout(3000)
  })

  await newPlayerMs(page, 'Aina', { looks: 0 })
  // The creator, recorded on a second visit (the hero is saved): every look a player can roll.
  await page.goto('/character')
  await expect(page.getByRole('button', { name: T('character.save') })).toBeVisible({ timeout: 30_000 })
  await page.waitForTimeout(1500)
  await shot(page, 'tt-creator', async () => {
    for (let i = 0; i < 5; i++) {
      await page.getByRole('button', { name: T('character.randomise') }).click()
      await page.waitForTimeout(1100)
    }
    for (const tab of ['hair', 'outfit', 'gear']) {
      await page.getByRole('tab', { name: T(`character.tabs.${tab}`) }).click()
      await page.waitForTimeout(1300)
    }
  })
  await page.getByRole('button', { name: T('character.save') }).click()
  await expect(page).toHaveURL(/\/home$/, { timeout: 30_000 })
  await page.waitForTimeout(2500)
  await shot(page, 'tt-home', () => page.waitForTimeout(3500))

  await enterWorldMs(page)
  await world(page, 'greenhaven')
  await shot(page, 'tt-walk', () => Promise.all([glide(page, PLAY, { tilt: 44, distance: 18, yaw: 35 }, 6000), walk(page, [['ArrowUp', 2200], ['ArrowLeft', 1800], ['ArrowUp', 1500]])]))

  await elder(page)

  await battle(page, 'tt-battle-1', { kind: 'sproutling' })
  await battle(page, 'tt-battle-2', { missFirst: true })
  for (let i = 3; i < 8 && (await level(page)) < 2; i++) await battle(page, `tt-battle-${i}`)

  if ((await level(page)) >= 2) {
    await page.goto('/pet')
    await expect(page.getByRole('button', { name: T('pet.hatch') })).toBeVisible({ timeout: 30_000 })
    await page.waitForTimeout(1500)
    await shot(page, 'tt-pet', async () => {
      await page.waitForTimeout(600)
      await page.getByRole('button', { name: /Naga/ }).first().click()
      await page.waitForTimeout(1200)
      await page.getByRole('button', { name: T('pet.hatch') }).click()
      await page.waitForTimeout(6000)
    })
    await world(page, 'greenhaven')
  } else console.warn('SHOT SKIPPED tt-pet: still level 1')

  // Three islands, three subjects: Science Island, Mathematics Mountains, Language Kingdom.
  await sailTo(page, 'science_island', 'tt-boat')
  await shot(page, 'tt-walk-science', () => Promise.all([glide(page, PLAY, { tilt: 46, distance: 20, yaw: 40 }, 5000), walk(page, [['ArrowUp', 2000], ['ArrowRight', 1800]])]))
  await battle(page, 'tt-battle-science')
  await sailTo(page, 'mathematics_mountains')
  await shot(page, 'tt-walk-maths', () => Promise.all([glide(page, PLAY, { tilt: 46, distance: 20, yaw: 320 }, 5000), walk(page, [['ArrowUp', 2000], ['ArrowLeft', 1800]])]))
  await battle(page, 'tt-battle-maths')
  await sailTo(page, 'language_kingdom')
  await shot(page, 'tt-walk-language', () => Promise.all([glide(page, PLAY, { tilt: 46, distance: 20, yaw: 30 }, 5000), walk(page, [['ArrowUp', 2000], ['ArrowRight', 1800]])]))
  await battle(page, 'tt-battle-language')

  // A JavaScript lesson: run real code, then predict its output.
  await page.goto('/academy')
  await page.getByRole('link', { name: /JavaScript/ }).first().click()
  await page.getByRole('link', { name: /^1\.1 / }).click()
  const js = lessonOf('javascript-basics.json')
  await expect(page.getByText(js[0].text)).toBeVisible({ timeout: 20_000 })
  await page.waitForTimeout(1200)
  await shot(page, 'tt-code', async () => {
    for (const s of js.slice(0, 2)) {
      await expect(page.getByText(s.text)).toBeVisible({ timeout: 20_000 })
      await page.waitForTimeout(1500)
      if (s.kind === 'learn') await page.getByRole('button', { name: T('academy.run') }).click()
      if (s.kind === 'predict') await page.getByRole('button', { name: s.options!.find((o) => o.id === s.answer)!.text, exact: true }).click()
      await page.waitForTimeout(2200)
      await page.getByRole('button', { name: T('academy.continue') }).click()
    }
  })

  // An English lesson: word cards, then a pick.
  await page.goto('/hall')
  await page.getByRole('link', { name: /English|Inggeris/ }).first().click()
  await page.getByRole('link', { name: /^1\.1 / }).click()
  const en = lessonOf('english-basics.json')
  await expect(page.getByText(en[0].text, { exact: true }).first()).toBeVisible({ timeout: 20_000 })
  await page.waitForTimeout(1200)
  await shot(page, 'tt-english', async () => {
    for (const s of en.slice(0, 4)) {
      const shown = page.getByText(s.text, { exact: true }).first()
      if (s.kind === 'listen' && !(await shown.isVisible().catch(() => false))) continue
      await expect(shown).toBeVisible({ timeout: 20_000 })
      await page.waitForTimeout(1600)
      if (s.kind === 'pick' || s.kind === 'gap' || s.kind === 'listen') await page.getByRole('button', { name: s.options!.find((o) => o.id === s.answer)!.text, exact: true }).click()
      else if (s.kind !== 'card') break
      await page.waitForTimeout(1500)
      await page.getByRole('button', { name: T('academy.continue') }).click()
    }
    await page.waitForTimeout(800)
  })

  await page.goto('/library')
  await page.waitForTimeout(3000)
  await shot(page, 'tt-library', async () => {
    await page.waitForTimeout(1500)
    for (let i = 0; i < 8; i++) {
      await page.mouse.wheel(0, 120)
      await page.waitForTimeout(250)
    }
    await page.waitForTimeout(1000)
  })
})

// Re-records only the elder's story (npx playwright test ... tt-solo -g "tt npc").
test('tt npc', async ({ page }) => {
  test.setTimeout(600_000)
  await newPlayerMs(page, 'Aina', { looks: 2 })
  await enterWorldMs(page)
  await world(page, 'greenhaven')
  await elder(page)
})
