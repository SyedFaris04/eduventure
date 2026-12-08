import { readdirSync, readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'

// The test reads answers from the content files, like a student who knows them. The app never ships these files.
type Opt = { id: string; text: string }
type Q = { prompt: string; type: string; answer: unknown; options?: Opt[] | { left: Opt[]; right: Opt[] } }
const dir = new URL('../../content/questions/', import.meta.url)
const bank = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .flatMap((f) => (JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as { questions: Q[] }).questions)

export type GameState = { prompt: { kind: string; id?: string } | null; player: { x: number; y: number }; monsters: { kind: string; x: number; y: number }[] }
export const state = (page: Page) => page.evaluate(() => (window as unknown as { __game: { getState: () => GameState } }).__game.getState())

/** A new guest through onboarding and the creator. Born 2016 by default (safe-list name); pass a year and a name for an older player. */
export async function newPlayer(page: Page, opts: { year?: string; name?: string } = {}) {
  const next = () => page.getByRole('button', { name: 'Next', exact: true }).click()
  await page.goto('/welcome')
  // The walking tests tap far-off tiles; the Classic camera (the original, higher view) keeps them on screen.
  await page.evaluate(() => localStorage.setItem('eduventure.camera', JSON.stringify({ tilt: 52, distance: 22, fov: 30, turn: 0 })))
  await page.getByRole('button', { name: /Start Your Adventure/ }).click()
  await page.getByLabel('Year you were born').selectOption(opts.year ?? '2016')
  await next()
  await page.getByRole('button', { name: /Lower Secondary School/ }).click()
  await next()
  await page.getByPlaceholder('Search countries').fill('Malaysia') // phones page the list: search, as a player would
  await page.getByRole('listbox', { name: 'Where do you study?' }).getByRole('option', { name: /Malaysia/ }).click()
  await next()
  await page.getByRole('button', { name: /International/ }).click()
  await next()
  await page.getByRole('button', { name: 'Not sure / skip' }).click()
  await next()
  await next()
  await page.getByRole('button', { name: 'Science', exact: true }).click()
  await next()
  await next()
  await page.getByRole('button', { name: 'Save and continue' }).click()
  if (opts.name) {
    await page.getByRole('tab', { name: 'Name' }).click()
    await page.getByLabel('Hero name').fill(opts.name)
  }
  await page.getByRole('button', { name: 'Save hero' }).click()
  // The address changes once Home's code has loaded, which a freshly started dev server takes over 20 s to compile.
  await expect(page).toHaveURL(/\/home$/, { timeout: 60_000 })
}

export async function enterWorld(page: Page) {
  await page.getByRole('link', { name: /Enter the World/ }).click()
  await expect(page).toHaveURL(/\/world$/, { timeout: 60_000 }) // a fresh dev server compiles the 3D world first
  await page.waitForFunction(() => ((window as unknown as { __game?: { getState: () => GameState } }).__game?.getState().player.x ?? 0) > 0, null, { timeout: 30_000 })
}

/** Clicks the map at a grid point, wherever the 3D camera currently shows it. */
export async function clickGrid(page: Page, target: { x: number; y: number }) {
  const pt = await page.evaluate((p) => (window as unknown as { __world: { screenOf: (q: { x: number; y: number }) => { x: number; y: number } } }).__world.screenOf(p), target)
  const vp = page.viewportSize()!
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
  // Far targets are clamped into the open middle of the screen, clear of the HUD, minimap and controls; each tap still walks toward them.
  await page.mouse.click(clamp(pt.x, 60, vp.width - 230), clamp(pt.y, 150, vp.height - 230))
}

/** The bank question on screen: a code-reading question shows its program apart, after the first blank line. */
async function shownQuestion(page: Page) {
  const dialog = page.locator('section[role=dialog]')
  const lead = await dialog.locator('p.text-xl').innerText()
  const code = dialog.locator('pre code')
  const program = (await code.count()) ? (await code.innerText()).trim() : ''
  const q = bank.find((x) => {
    const [first, ...rest] = x.prompt.split('\n\n')
    return first === lead && rest.join('\n\n').trim() === program
  })
  if (!q) throw new Error(`question not found in content/questions: ${lead}`)
  return q
}

/** A multiple-choice answer button by its exact text (a page-wide name search also finds helpers like "level 8"). */
const choice = (page: Page, text: string) =>
  page.locator('section[role=dialog] button:has(> bdi)').filter({ has: page.getByText(text, { exact: true }) }).first()

export async function answerCorrectly(page: Page) {
  const q = await shownQuestion(page)
  const dialog = page.locator('section[role=dialog]')
  const list = (q.options ?? []) as Opt[]
  const submit = () => dialog.getByRole('button', { name: 'Answer', exact: true }).click()
  if (q.type === 'mcq') await choice(page, list.find((o) => o.id === q.answer)!.text).click()
  else if (q.type === 'true_false') await page.getByRole('button', { name: q.answer === 'true' ? /True/ : /False/ }).click()
  else if (q.type === 'multi_select') {
    for (const id of q.answer as string[]) await dialog.getByRole('button', { name: list.find((o) => o.id === id)!.text, exact: true }).click()
    await submit()
  } else if (q.type === 'ordering') {
    // Bubble each item up into place using the "Move … up" buttons.
    const target = (q.answer as string[]).map((id) => list.find((o) => o.id === id)!.text)
    const current = list.map((o) => o.text)
    for (let i = 0; i < target.length; i++) {
      for (let j = current.indexOf(target[i]); j > i; j--) {
        await dialog.getByRole('button', { name: `Move ${target[i]} up`, exact: true }).click()
        ;[current[j - 1], current[j]] = [current[j], current[j - 1]]
      }
    }
    await submit()
  } else if (q.type === 'matching') {
    const { left } = q.options as { left: Opt[] }
    const pairs = q.answer as Record<string, string>
    for (const [i, l] of left.entries()) await dialog.locator('select').nth(i).selectOption(pairs[l.id])
    await submit()
  } else {
    const a = q.answer as { value?: number; accept?: string[] }
    await page.getByLabel('Your answer').fill(q.type === 'numeric' ? String(a.value) : a.accept![0])
    await page.getByRole('button', { name: 'Answer', exact: true }).click()
  }
  await expect(page.getByText(/Correct!/)).toBeVisible({ timeout: 15_000 })
}

/** Answers wrongly when the question type makes that easy; returns false (and does nothing) otherwise. */
export async function answerWrongly(page: Page): Promise<boolean> {
  const q = await shownQuestion(page)
  const list = (q.options ?? []) as Opt[]
  if (q.type === 'mcq') await choice(page, list.find((o) => o.id !== q.answer)!.text).click()
  else if (q.type === 'true_false') await page.getByRole('button', { name: q.answer === 'true' ? /False/ : /True/ }).click()
  else if (q.type === 'numeric' || q.type === 'short_answer' || q.type === 'fill_blank') {
    await page.getByLabel('Your answer').fill('987654321')
    await page.getByRole('button', { name: 'Answer', exact: true }).click()
  } else if (q.type === 'multi_select' && list.some((o) => !(q.answer as string[]).includes(o.id))) {
    // Only a wrong choice ticked: always wrong. (Battles served random types, so the miss sometimes never came.)
    const dialog = page.locator('section[role=dialog]')
    await dialog.getByRole('button', { name: list.find((o) => !(q.answer as string[]).includes(o.id))!.text, exact: true }).click()
    await dialog.getByRole('button', { name: 'Answer', exact: true }).click()
  } else if (q.type === 'ordering' && list.map((o) => o.id).join() !== (q.answer as string[]).join()) {
    await page.locator('section[role=dialog]').getByRole('button', { name: 'Answer', exact: true }).click() // as shown, which isn't the answer
  } else return false
  await expect(page.getByText('Why not?')).toBeVisible({ timeout: 15_000 })
  return true
}

export const place = (page: Page) => page.evaluate(() => (window as unknown as { __place: { getState: () => { place: string } } }).__place.getState().place)
export const promptIs = (page: Page, kind: string, id?: string) =>
  page.waitForFunction(
    ([k, i]) => {
      const p = (window as unknown as { __game: { getState: () => GameState } }).__game.getState().prompt
      return p?.kind === k && (!i || p.id === i)
    },
    [kind, id] as const,
    { timeout: 25_000 },
  )

/** Taps toward a tile until the given prompt appears (the camera eases, so each tap is re-aimed). */
export async function walkUntil(page: Page, target: { x: number; y: number }, kind: string, id?: string) {
  for (let i = 0; i < 12; i++) {
    const p = (await state(page)).prompt
    if (p?.kind === kind && (!id || p.id === id)) return
    await clickGrid(page, target)
    await promptIs(page, kind, id).catch(() => undefined)
  }
  await promptIs(page, kind, id)
}

export async function sail(page: Page, button: RegExp, to: string) {
  await page.keyboard.press('e')
  const jetty = page.getByRole('dialog', { name: "Pak Hamid's jetty" })
  await expect(jetty).toBeVisible()
  await jetty.getByRole('button', { name: button }).click()
  await expect(page.getByText(/Sailing to/)).toBeVisible()
  await page.waitForFunction((p) => (window as unknown as { __place: { getState: () => { place: string } } }).__place.getState().place === p, to, { timeout: 40_000 })
  await page.waitForFunction(() => ((window as unknown as { __game: { getState: () => GameState } }).__game.getState().player.x ?? 0) > 0, null, { timeout: 30_000 })
}

/** The page does not scroll either way, and no box clips or scrolls its own content (a modal's body may). */
export async function expectFits(page: Page, name: string, { boxes = true, root = 'main' } = {}) {
  await page.waitForTimeout(600)
  const m = await page.evaluate(() => ({
    h: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight),
    w: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    vh: innerHeight,
    vw: innerWidth,
  }))
  expect.soft(m.h, `${name}: ${m.h}px tall on a ${m.vh}px screen`).toBeLessThanOrEqual(m.vh + 1)
  expect.soft(m.w, `${name}: ${m.w}px wide on a ${m.vw}px screen`).toBeLessThanOrEqual(m.vw + 1)
  // Fitting by shrinking must stay readable: a fit box that shrank below half size was a layout bug (the Journal's
  // quest list once collapsed to a tiny box).
  const scales = await page.evaluate(() =>
    [...document.querySelectorAll('[data-fit="content"]')].map((e) => Number(/scale\(([\d.]+)\)/.exec((e as HTMLElement).style.transform)?.[1] ?? 1)),
  )
  expect.soft(Math.min(1, ...scales), `${name}: shrunk to ${Math.min(1, ...scales)} to fit`).toBeGreaterThanOrEqual(0.5)
  if (!boxes) return
  const clipped = await page.evaluate((root) =>
    [...document.querySelectorAll(`${root} *`)]
      .filter((e) => {
        const el = e as HTMLElement
        const css = getComputedStyle(el)
        const oy = css.overflowY
        // A deliberate line clamp (text ending in …) is not a clipped layout.
        if (css.webkitLineClamp && css.webkitLineClamp !== 'none') return false
        return oy !== 'visible' && el.clientHeight > 24 && el.scrollHeight > el.clientHeight + 2 && !el.closest('dialog') && !(el instanceof HTMLSelectElement)
      })
      .map((e) => `${e.tagName.toLowerCase()}.${(e as HTMLElement).className.toString().split(' ').slice(0, 4).join('.')} (${(e as HTMLElement).scrollHeight}>${(e as HTMLElement).clientHeight})`),
    root,
  )
  expect.soft(clipped, `${name}: boxes that clip or scroll their content`).toEqual([])
}
