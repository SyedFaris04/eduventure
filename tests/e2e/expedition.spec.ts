import { readFileSync } from 'node:fs'
import { expect, test, type Locator, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { createClient } from '@supabase/supabase-js'
import { DOOR_FRONT } from '../../src/features/expedition/door'
import { enterWorld, expectFits, newPlayer, promptIs, walkUntil, type GameState } from './helpers'

// The Lost Treasure Expedition (decision #94) end to end: a player of each age group reads their clue, digs up all
// five fragments, walks through the door on Greenhaven and opens the vault. The expedition is a test-only copy made
// here and ended afterwards, so real players never see it and the owner's draft is never touched.

// Playwright doesn't load .env files: read the project and the owner's admin account (never committed).
const env: Record<string, string> = {}
for (const f of ['.env.local', '.env.test.local']) {
  try {
    for (const line of readFileSync(f, 'utf8').split(/\r?\n/)) {
      const m = /^([A-Z_]+)=(.*)$/.exec(line.trim())
      if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '')
    }
  } catch {
    // missing file: the test skips
  }
}
const ready = Boolean(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY && env.TEST_ADMIN_EMAIL && env.TEST_ADMIN_PASSWORD)
test.skip(!ready, 'needs .env.local and .env.test.local')

type Band = 'under13' | 'teen' | 'adult'
type Clue = { idx: number; place: string; spot: { x: number; y: number }; versions: Record<Band, { en: string }> }
const CLUES = (JSON.parse(readFileSync('content/expeditions/lost-treasure.json', 'utf8')) as { clues: Clue[] }).clues
const SIZES = [
  { width: 740, height: 360 },
  { width: 640, height: 300 },
  { width: 844, height: 390 },
]

const admin = ready ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } }) : null
let eventId = ''

test.beforeAll(async () => {
  if (!admin) return
  const { error } = await admin.auth.signInWithPassword({ email: env.TEST_ADMIN_EMAIL, password: env.TEST_ADMIN_PASSWORD })
  if (error) throw error
  eventId = `test_e2e_exp_${Date.now().toString(36)}`
  const iso = (ms: number) => new Date(Date.now() + ms).toISOString()
  const saved = await admin.rpc('admin_save_event', {
    p: { id: eventId, kind: 'expedition', expedition: 'lost_treasure', test_only: true, starts_at: iso(-60_000), ends_at: iso(6 * 3_600_000) },
  })
  if (saved.error) throw saved.error
  const scheduled = await admin.rpc('admin_schedule_event', { p_id: eventId })
  if (scheduled.error) throw scheduled.error
})

test.afterAll(async () => {
  if (admin && eventId) await admin.rpc('admin_end_event', { p_id: eventId })
})

type PlaceStore = { setState: (s: object) => void; getState: () => { place: string } }
/** Puts the player on a tile of a place, the way the Academy door returns them to a spot, and waits until they stand there. */
async function standAt(page: Page, place: string, at: { x: number; y: number }) {
  await page.evaluate(([p, a]) => (window as unknown as { __place: PlaceStore }).__place.setState({ place: p, resumeAt: a, arriving: false }), [place, at] as const)
  await page.waitForFunction(
    ([p, a]) => {
      const w = window as unknown as { __place: PlaceStore; __game?: { getState: () => GameState } }
      const me = w.__game?.getState().player
      return w.__place.getState().place === p && Math.floor(me?.x ?? -1) === a.x && Math.floor(me?.y ?? -1) === a.y
    },
    [place, at] as const,
    { timeout: 40_000 },
  )
}

/** At each phone size held sideways: no page scroll, and the panel's body shows everything without scrolling. */
async function fitsSideways(page: Page, name: string, panel: Locator) {
  const desk = page.viewportSize()!
  for (const size of SIZES) {
    await page.setViewportSize(size)
    const at = `${name} at ${size.width} × ${size.height}`
    await expectFits(page, at, { boxes: false }) // the HUD's round picture crops on purpose; the panel is checked below
    await expect(panel).toBeInViewport({ ratio: 1 })
    const spill = await panel.evaluate((d) => {
      const body = d.lastElementChild as HTMLElement
      return body.scrollHeight - body.clientHeight
    })
    expect.soft(spill, `${at}: the panel scrolls ${spill}px`).toBeLessThanOrEqual(1)
  }
  await page.setViewportSize(desk)
}

/** With Dig showing: no page scroll, Dig and the Expedition button fully on screen, and Dig over no other button. */
async function digFitsSideways(page: Page, band: string) {
  const desk = page.viewportSize()!
  for (const size of [...SIZES, desk]) {
    await page.setViewportSize(size)
    const at = `world with Dig (${band}) at ${size.width} × ${size.height}`
    await expectFits(page, at, { boxes: false }) // the HUD's round picture crops on purpose
    await expect(page.getByRole('button', { name: 'Dig', exact: true })).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: 'Expedition', exact: true })).toBeInViewport({ ratio: 1 })
    const under = await page.evaluate(() => {
      const buttons = [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length > 0)
      const dig = buttons.find((b) => b.textContent?.trim() === 'Dig')!.getBoundingClientRect()
      return buttons
        .filter((b) => b.textContent?.trim() !== 'Dig')
        .filter((b) => {
          const r = b.getBoundingClientRect()
          return r.width > 0 && r.left < dig.right && r.right > dig.left && r.top < dig.bottom && r.bottom > dig.top
        })
        .map((b) => b.getAttribute('aria-label') ?? b.textContent?.trim())
    })
    expect.soft(under, `${at}: buttons under Dig`).toEqual([])
  }
  await page.setViewportSize(desk)
  await audit(page, `world with Dig (${band})`)
}

async function audit(page: Page, name: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).exclude('canvas').analyze()
  const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id} (${v.impact}): ${v.help}`)
  expect.soft(bad, `${name}: accessibility problems`).toEqual([])
}

for (const [year, band] of [['2016', 'under13'], ['2011', 'teen'], ['2000', 'adult']] as const)
  test(`a player of each age group finishes the expedition: ${band}`, async ({ page }) => {
    test.setTimeout(480_000)
    // Older players type a name; a child's comes from the safe list.
    await newPlayer(page, { year, name: band === 'under13' ? undefined : 'Map Reader' })
    await page.evaluate(([p, a]) => (window as unknown as { __place: PlaceStore }).__place.setState({ place: p, resumeAt: a, arriving: false }), [CLUES[0].place, CLUES[0].spot] as const)
    await enterWorld(page)

    for (const clue of CLUES) {
      await standAt(page, clue.place, clue.spot)
      await page.getByRole('button', { name: 'Expedition', exact: true }).click()
      const map = page.getByRole('dialog', { name: 'Map' })
      await expect(map.getByText(clue.versions[band].en)).toBeVisible()
      // The first clue's panel (each age group's wording is a different length) fits a phone, and has no serious axe problems.
      if (clue.idx === 1) {
        await fitsSideways(page, `Map panel (${band})`, map)
        await audit(page, `Map panel (${band})`)
      }
      await map.getByRole('button', { name: 'Close' }).click()
      // Review finding: Dig (and the Expedition button) are checked on a phone held sideways too, and by axe.
      if (clue.idx === 1) await digFitsSideways(page, band)
      await page.getByRole('button', { name: 'Dig', exact: true }).click()
      await expect(page.getByRole('status').filter({ hasText: clue.idx < 5 ? `You found map fragment ${clue.idx}!` : 'All five fragments!' })).toBeVisible()
    }

    // The door on Greenhaven opens to a player with all five fragments.
    await standAt(page, 'greenhaven', DOOR_FRONT)
    await promptIs(page, 'vault_door')
    await page.keyboard.press('e')
    await page.waitForFunction(() => (window as unknown as { __place: PlaceStore }).__place.getState().place === 'treasure_vault', null, { timeout: 40_000 })
    await promptIs(page, 'vault_exit') // the hero stands at the vault's arrival, by the way out
    await walkUntil(page, { x: 6, y: 3 }, 'vault_chest')
    await page.keyboard.press('e')
    const reward = page.getByRole('dialog', { name: 'Open the treasure' })
    await expect(reward.getByText('You found the Lost Treasure!')).toBeVisible()
    await expect(reward.getByText("Explorer's hat")).toBeVisible()
    await fitsSideways(page, `vault (${band})`, reward)
    await audit(page, `vault (${band})`)
  })
