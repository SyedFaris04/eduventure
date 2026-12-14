import { readdirSync, readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'

// Malay labels for the recordings, read from the game's own translation file by key (so a reworded label can't
// silently break a shot), plus Malay versions of the e2e helpers that sign up and answer questions.

const read = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'))
const MS = read('../../../../src/i18n/locales/ms.json')

/** The game's Malay text for a translation key, with {{name}} filled in. Throws on a missing key. */
export function T(key: string, vars: Record<string, string | number> = {}): string {
  const v = key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], MS)
  if (typeof v !== 'string') throw new Error(`no Malay text for ${key}`)
  return v.replace(/\{\{(\w+)\}\}/g, (_, k: string) => String(vars[k] ?? ''))
}

export type GameState = { prompt: { kind: string; id?: string } | null; player: { x: number; y: number }; monsters: { kind: string; x: number; y: number }[] }
export const state = (page: Page) => page.evaluate(() => (window as unknown as { __game: { getState: () => GameState } }).__game.getState())

/**
 * A new adult guest (born 2000) through onboarding and the creator, in Malay. Rolls a few looks, names the hero.
 * `pickSubjects` replaces the default Science pick (it may film the step); levels without grades skip that step.
 */
export async function newPlayerMs(page: Page, name: string, { looks = 3, year = '2000', level = 'lower_secondary', pickSubjects }: { looks?: number; year?: string; level?: string; pickSubjects?: () => Promise<void> } = {}) {
  const next = () => page.getByRole('button', { name: T('common.next'), exact: true }).click()
  await page.goto('/welcome')
  await page.evaluate(() => localStorage.setItem('eduventure.camera', JSON.stringify({ tilt: 40, distance: 15, fov: 30, yaw: 0 })))
  await page.getByRole('button', { name: new RegExp(T('welcome.start')) }).click()
  await page.getByLabel(T('auth.birthYear')).selectOption(year)
  await next()
  await page.getByRole('button', { name: new RegExp(T(`levels.${level}.name`).replace(/[/()]/g, '.')) }).click()
  await next()
  await page.getByPlaceholder(T('onboarding.searchCountry')).fill('Malaysia')
  await page.getByRole('listbox', { name: T('onboarding.steps.country') }).getByRole('option', { name: /Malaysia/ }).click()
  await next()
  await page.getByRole('button', { name: /International|Antarabangsa/ }).click()
  await next()
  if (level === 'lower_secondary') {
    await page.getByRole('button', { name: T('onboarding.gradeSkip') }).click()
    await next()
  }
  await next()
  await (pickSubjects ?? (() => page.getByRole('button', { name: /^(Science|Sains)$/ }).click()))()
  await next()
  await next()
  await page.getByRole('button', { name: T('onboarding.finish') }).click()
  await expect(page.getByRole('button', { name: T('character.save') })).toBeVisible({ timeout: 30_000 })
  for (let i = 0; i < looks; i++) await page.getByRole('button', { name: T('character.randomise') }).click()
  await page.getByRole('tab', { name: T('character.tabs.name') }).click()
  await page.getByLabel(T('character.nameLabel')).fill(name)
  await page.getByRole('button', { name: T('character.save') }).click()
  await expect(page).toHaveURL(/\/home$/, { timeout: 60_000 })
}

export async function enterWorldMs(page: Page) {
  await page.getByRole('link', { name: new RegExp(T('home.enterWorld')) }).click()
  await expect(page).toHaveURL(/\/world$/, { timeout: 60_000 })
  await page.waitForFunction(() => ((window as unknown as { __game?: { getState: () => GameState } }).__game?.getState().player.x ?? 0) > 0, null, { timeout: 30_000 })
}

// The answers come from the question files, like the e2e tests (the app never ships them).
export type Opt = { id: string; text: string }
type Q = { id: string; prompt: string; type: string; subject: string; answer: unknown; options?: Opt[] | { left: Opt[]; right: Opt[] } }
const dir = new URL('../../../../content/questions/', import.meta.url)
export const bank = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .flatMap((f) => (JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as { questions: Q[] }).questions)

const dialog = (page: Page) => page.locator('section[role=dialog]')
/** The bank question on screen (a code question shows its program apart, after the first blank line). */
export async function shownQuestion(page: Page) {
  const lead = await dialog(page).locator('p.text-xl').innerText()
  const code = dialog(page).locator('pre code')
  const program = (await code.count()) ? (await code.innerText()).trim() : ''
  const q = bank.find((x) => {
    const [first, ...rest] = x.prompt.split('\n\n')
    return first === lead && rest.join('\n\n').trim() === program
  })
  if (!q) throw new Error(`question not found in content/questions: ${lead}`)
  return q
}
const choice = (page: Page, text: string) => dialog(page).locator('button:has(> bdi)').filter({ has: page.getByText(text, { exact: true }) }).first()
// The true/false buttons carry an icon in their name ("✓ Betul", "✗ Salah"): match the word at the end.
const tf = (page: Page, yes: boolean) => dialog(page).getByRole('button', { name: new RegExp(`${yes ? T('battle.true') : T('battle.false')}$`) })
const submit = (page: Page) => dialog(page).getByRole('button', { name: T('battle.submit'), exact: true }).click()

/** Every question answered right, with the wall-clock time it was read off the screen (for placing it in a clip). */
export const seen: { id: string; subject: string; at: number }[] = []

/** Answers the question on screen correctly, at a pace a viewer can follow; returns its subject. */
export async function answerRight(page: Page) {
  const q = await shownQuestion(page)
  seen.push({ id: q.id, subject: q.subject, at: Date.now() })
  const list = (q.options ?? []) as Opt[]
  if (q.type === 'mcq') await choice(page, list.find((o) => o.id === q.answer)!.text).click()
  else if (q.type === 'true_false') await tf(page, q.answer === 'true').click()
  else if (q.type === 'multi_select') {
    for (const id of q.answer as string[]) await dialog(page).getByRole('button', { name: list.find((o) => o.id === id)!.text, exact: true }).click()
    await submit(page)
  } else if (q.type === 'ordering') {
    const target = (q.answer as string[]).map((id) => list.find((o) => o.id === id)!.text)
    const current = list.map((o) => o.text)
    for (let i = 0; i < target.length; i++) {
      for (let j = current.indexOf(target[i]); j > i; j--) {
        await dialog(page).getByRole('button', { name: T('battle.moveUp', { item: target[i] }), exact: true }).click()
        ;[current[j - 1], current[j]] = [current[j], current[j - 1]]
      }
    }
    await submit(page)
  } else if (q.type === 'matching') {
    const { left } = q.options as { left: Opt[] }
    const pairs = q.answer as Record<string, string>
    for (const [i, l] of left.entries()) await dialog(page).locator('select').nth(i).selectOption(pairs[l.id])
    await submit(page)
  } else {
    const a = q.answer as { value?: number; accept?: string[] }
    await page.getByLabel(T('battle.yourAnswer')).pressSequentially(q.type === 'numeric' ? String(a.value) : a.accept![0], { delay: 60 })
    await submit(page)
  }
  await expect(page.getByText(T('battle.correct'), { exact: false }).first()).toBeVisible({ timeout: 15_000 })
  return q.subject
}

/** Answers wrongly when the question type makes that easy; false (and nothing done) otherwise. */
export async function answerWrong(page: Page): Promise<boolean> {
  const q = await shownQuestion(page)
  const list = (q.options ?? []) as Opt[]
  if (q.type === 'mcq') await choice(page, list.find((o) => o.id !== q.answer)!.text).click()
  else if (q.type === 'true_false') await tf(page, q.answer !== 'true').click()
  else return false
  await expect(dialog(page).getByText(T('review.whyNot'))).toBeVisible({ timeout: 15_000 })
  return true
}
