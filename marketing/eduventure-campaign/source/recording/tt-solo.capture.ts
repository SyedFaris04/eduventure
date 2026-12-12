import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { glide, setCamera, walk, type Cam } from './camera'
import { answerRight, answerWrong, enterWorldMs, newPlayerMs, state, T, type GameState } from './ms'
import { RECORDINGS, shot } from './recorder'

// TikTok series, one new player's first session in the game's Malay interface (local dev server, live Supabase
// project): loading, welcome, the creator, Home, the world, the elder's story, battles on four islands with real
// questions, a level-up, the pet hatching, a coding lesson and an English lesson. Every shot is the real game.

const PLAY: Cam = { tilt: 40, distance: 15, yaw: 0 }
// Walking to a monster happens off camera, under the wider classic view (far tiles stay on screen, as in the e2e tests).
const CLASSIC: Cam = { tilt: 52, distance: 22, yaw: 0 }
// Each island's weather comes from its own cycle (src/world3d/weather.ts); ?weather= picks a dry spell for filming.
const WEATHER: Record<string, string> = { greenhaven: 'leaves', science_island: 'clear', mathematics_mountains: 'snow', language_kingdom: 'petals' }

/** Reloads the world (the island is kept on this device) with that island's chosen weather. */
async function world(page: Page, place: string) {
  await page.goto(`/world?weather=${WEATHER[place]}`)
  await page.waitForFunction(() => ((window as unknown as { __game?: { getState: () => GameState } }).__game?.getState().player.x ?? 0) > 0, null, { timeout: 60_000 })
  await setCamera(page, PLAY)
  await page.waitForTimeout(2500)
}
const SUBJECTS = `${RECORDINGS}tt-subjects.json` // which subjects each battle clip asked (for honest on-screen labels)
const subjects: Record<string, string[]> = {}

type W = { __world: { screenOf: (q: { x: number; y: number }) => { x: number; y: number } } }
/** Taps the map at a grid point, kept in the open middle of the portrait screen (clear of the hero card and map). */
async function tap(page: Page, target: { x: number; y: number }) {
  const { pt, w, h } = await page.evaluate((p) => ({ pt: (window as unknown as W).__world.screenOf(p), w: innerWidth, h: innerHeight }), target)
  const boxes = await Promise.all([page.getByRole('region', { name: T('world.hud') }), page.getByRole('button', { name: T('world.minimapEnlarge') })].map((l) => l.boundingBox().catch(() => null)))
  const top = Math.max(160, ...boxes.map((b) => (b ? b.y + b.height + 24 : 0)))
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
  await page.mouse.click(clamp(pt.x, 70, w - 70), clamp(pt.y, top, h - 260))
}
const promptIs = (page: Page, kind: string) => page.waitForFunction((k) => (window as unknown as { __game: { getState: () => GameState } }).__game.getState().prompt?.kind === k, kind, { timeout: 8_000 })
const level = async (page: Page) => Number(new RegExp(T('world.levelShort', { level: '(\\d+)' })).exec(await page.getByRole('region', { name: T('world.hud') }).innerText())?.[1] ?? 1)

async function toMonster(page: Page, kind?: string) {
  await setCamera(page, CLASSIC)
  for (let i = 0; i < 16 && (await state(page)).prompt?.kind !== 'monster'; i++) {
    const s = await state(page)
    const m = s.monsters.filter((x) => !kind || x.kind === kind).sort((a, b) => Math.hypot(a.x - s.player.x, a.y - s.player.y) - Math.hypot(b.x - s.player.x, b.y - s.player.y))[0]
    await tap(page, m)
    await promptIs(page, 'monster').catch(() => undefined)
  }
  await setCamera(page, PLAY)
  return (await state(page)).prompt?.kind === 'monster'
}

/** Walks (unrecorded) to the nearest monster, then records the whole battle at a pace a viewer can follow. */
async function battle(page: Page, name: string, { kind, missFirst = false }: { kind?: string; missFirst?: boolean } = {}) {
  if (!(await toMonster(page, kind)) && !(await toMonster(page))) return console.warn(`SHOT SKIPPED ${name}: never reached a monster`)
  await page.waitForTimeout(1500) // the camera eases back to the play view
  const before = await level(page)
  const asked: string[] = []
  await shot(page, name, async () => {
    await page.waitForTimeout(700)
    await page.keyboard.press('e')
    await expect(page.getByRole('dialog', { name: new RegExp(T('battle.title', { name: '' }).trim()) })).toBeVisible()
    let missed = !missFirst
    const back = page.getByRole('button', { name: T('battle.backToVillage') })
    for (let i = 0; i < 30 && !(await back.count()); i++) {
      await page.waitForTimeout(1600) // a moment to read the question
      if (missed || !(missed = await answerWrong(page))) asked.push(await answerRight(page))
      await page.waitForTimeout(1500) // the attack lands, damage and rewards show
      const cont = page.getByRole('button', { name: T('battle.continue') })
      if (await cont.count()) {
        await page.waitForTimeout(1500)
        await cont.click({ timeout: 3000 }).catch(() => undefined) // gone if the victory cutscene took over
      }
    }
    await page.waitForTimeout(3500) // Victory, XP and gold (and a level-up if it comes)
  })
  const back = page.getByRole('button', { name: T('battle.backToVillage') })
  if (await back.isVisible().catch(() => false)) await back.click()
  else await page.keyboard.press('Escape')
  await page.waitForTimeout(1500)
  subjects[name] = asked
  writeFileSync(SUBJECTS, JSON.stringify(subjects, null, 2))
  if ((await level(page)) > before) copyFileSync(`${RECORDINGS}${name}.mp4`, `${RECORDINGS}tt-levelup.mp4`)
}

async function sailTo(page: Page, to: string, name?: string) {
  const go = async () => {
    await page.evaluate((p) => (window as unknown as { __game: { setState: (s: object) => void } }).__game.setState({ travel: { to: p } }), to)
    await page.waitForFunction((p) => (window as unknown as { __place: { getState: () => { place: string } } }).__place.getState().place === p, to, { timeout: 60_000 })
    await page.waitForTimeout(3500)
  }
  if (name) await shot(page, name, go)
  else await go()
  await world(page, to)
}

/** The story begins: Tok Rowan (tile 12, 29) tells it, and the first quest appears in the tracker. */
async function elder(page: Page) {
  for (let i = 0; i < 8 && (await state(page)).prompt?.kind !== 'npc'; i++) {
    await page.waitForTimeout(1200)
    await tap(page, { x: 12.5, y: 29.5 })
    await promptIs(page, 'npc').catch(() => undefined)
  }
  await page.waitForTimeout(1000)
  await shot(page, 'tt-npc', async () => {
    await page.waitForTimeout(600)
    await page.keyboard.press('e') // the name tag and the gold button both say "talk to": E is the game's own key for it
    const talk = page.getByRole('dialog', { name: T('npc.elder.name') })
    await expect(talk).toBeVisible()
    for (let i = 0; i < 4 && (await talk.count()); i++) {
      await page.waitForTimeout(2600)
      await talk.getByRole('button', { name: new RegExp(`${T('common.next')}|${T('common.close')}`) }).first().click()
    }
    await page.waitForTimeout(2500) // the quest appears in the tracker
  })
}

type Step = { kind: string; text: string; options?: { id: string; text: string }[]; answer?: string; answer_text?: string }
const lessonOf = (file: string) => (JSON.parse(readFileSync(new URL(`../../../../content/courses/${file}`, import.meta.url), 'utf8')) as { units: { lessons: { steps: Step[] }[] }[] }).units[0].lessons[0].steps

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
