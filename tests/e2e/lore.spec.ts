import { readFileSync } from 'node:fs'
import { expect, test, type Locator, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { expectFits, newPlayer, promptIs } from './helpers'

// The explorer's notebooks (decision #96): a new player finds Greenhaven's notebook at its reading stand, reads page 1
// and sees how far page 2 is, then finds it in the Journal's Lore tab. The pages are in the owner's review, so the
// test swaps the longest page in as published (in the network reply only) to check it fits a small phone held
// sideways. Then the owner's /admin lists every page for review. Nothing is published.

// Playwright doesn't load .env files: read the owner's admin account (never committed).
const env: Record<string, string> = {}
for (const f of ['.env.local', '.env.test.local']) {
  try {
    for (const line of readFileSync(f, 'utf8').split(/\r?\n/)) {
      const m = /^([A-Z_]+)=(.*)$/.exec(line.trim())
      if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '')
    }
  } catch {
    // missing file: the admin part skips
  }
}

type Page1 = { page: number; open: boolean; published: boolean; title?: string; text?: string; sources?: string[] }
type Book = { id: string; found: boolean; title?: string; writer?: string; pages?: Page1[] }
const SIZES = [
  { width: 740, height: 360 },
  { width: 640, height: 300 },
  { width: 844, height: 390 },
]
// The longest page of all five notebooks, in either language, counting its sources (they show under the words).
const longest = (() => {
  const books = ['greenhaven', 'science_island', 'mathematics_mountains', 'technology_city', 'language_kingdom'].map(
    (b) => JSON.parse(readFileSync(`content/lore/${b}.json`, 'utf8')) as { pages: { title: { en: string; ms: string }; text: { en: string; ms: string }; facts: { source: string }[] }[] },
  )
  const all = books.flatMap((b) => b.pages.flatMap((p) => (['en', 'ms'] as const).map((l) => ({ title: p.title[l], text: p.text[l], sources: p.facts.map((f) => f.source) }))))
  const size = (p: { text: string; sources: string[] }) => p.text.length + p.sources.join(' · ').length
  return all.sort((a, b) => size(b) - size(a))[0]
})()

/** Greenhaven's pages 1, 3 and 5 (the reward pages) arrive published with the longest page's words, in this browser only. */
async function showLongestPage(page: Page) {
  await page.route(/\/rest\/v1\/rpc\/(my_lore|find_lore_book)/, async (route) => {
    const res = await route.fetch()
    const json = (await res.json()) as { books?: Book[] }
    const gh = json.books?.find((b) => b.id === 'greenhaven')
    if (gh?.found && gh.pages) {
      Object.assign(gh, { title: "Pak Hamid's Sea Diary", writer: 'Pak Hamid' })
      for (const i of [0, 2, 4]) Object.assign(gh.pages[i], { open: true, published: true, ...longest })
    }
    await route.fulfill({ response: res, json })
  })
}

async function audit(page: Page, name: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).exclude('canvas').analyze()
  const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id} (${v.impact}): ${v.help}`)
  expect.soft(bad, `${name}: accessibility problems`).toEqual([])
}

/** At each phone size held sideways: no page scroll, the panel fully on screen, and (a dialog) its body not scrolling. */
async function fitsSideways(page: Page, name: string, panel: Locator, { dialog = false } = {}) {
  const desk = page.viewportSize()!
  for (const size of SIZES) {
    await page.setViewportSize(size)
    const at = `${name} at ${size.width} × ${size.height}`
    await expectFits(page, at, { boxes: !dialog })
    await expect.soft(panel, at).toBeInViewport({ ratio: 0.99 }) // the Journal's scale-to-fit leaves sub-pixel edges
    if (dialog) {
      const spill = await panel.evaluate((d) => Math.max(...[...d.children].map((c) => c.scrollHeight - c.clientHeight)))
      expect.soft(spill, `${at}: the notebook scrolls ${spill}px`).toBeLessThanOrEqual(1)
    }
    await page.screenshot({ path: `test-results/lore-${name.replace(/\W+/g, '-')}-${size.width}x${size.height}.png` })
  }
  await page.setViewportSize(desk)
  await audit(page, name)
}

test('a new player finds a notebook at its stand, reads it, and finds it in the Journal', async ({ page }) => {
  test.setTimeout(240_000)
  await newPlayer(page)
  await showLongestPage(page)
  // Start beside Greenhaven's reading stand (13, 33), by the Knowledge Crystal.
  await page.evaluate(() => (window as unknown as { __place: { setState: (s: object) => void } }).__place.setState({ resumeAt: { x: 14, y: 33 } }))
  await page.getByRole('link', { name: /Enter the World/ }).click()
  await promptIs(page, 'lore')
  await expect(page.getByRole('button', { name: 'Read' })).toBeVisible()
  await page.keyboard.press('e')

  const reader = page.getByRole('dialog', { name: "Pak Hamid's Sea Diary" })
  await expect(reader).toBeVisible({ timeout: 20_000 })
  await expect(reader.getByText(longest.text)).toBeVisible()
  await expect(reader.getByText('Page 1 of 5')).toBeVisible()
  await fitsSideways(page, 'notebook page 1', reader, { dialog: true })
  await reader.getByRole('button', { name: 'Next page' }).click()
  await expect(reader.getByText(/Answer 5 different questions right to read on \(\d+ so far\)/)).toBeVisible()
  // The reward pages, published, with the longest words: each still fits with no scrolling.
  await reader.getByRole('button', { name: 'Next page' }).click()
  await expect(reader.getByText('Page 3 of 5')).toBeVisible()
  await fitsSideways(page, 'notebook page 3', reader, { dialog: true })
  for (let i = 0; i < 2; i++) await reader.getByRole('button', { name: 'Next page' }).click()
  await expect(reader.getByText('Page 5 of 5')).toBeVisible()
  await fitsSideways(page, 'notebook page 5', reader, { dialog: true })
  await reader.getByRole('button', { name: 'Close' }).click()
  await expect(reader).toBeHidden()

  // The Journal's Lore tab: the found notebook, and the others only by island.
  await page.goto('/journal')
  await page.getByRole('tab', { name: 'Lore' }).click()
  // Pages 1, 3 and 5 arrive open (the swapped-in reply above).
  await expect(page.getByRole('button', { name: /Pak Hamid's Sea Diary.*3 of 5 pages/ })).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('Somewhere on Science Island')).toBeVisible()
  await fitsSideways(page, 'journal lore', page.getByRole('list', { name: "Explorer's notebooks" }))
  await page.getByRole('button', { name: /Pak Hamid's Sea Diary/ }).click()
  await fitsSideways(page, 'journal notebook', page.getByRole('region', { name: "Pak Hamid's Sea Diary" }))
})

test("the owner's /admin lists every notebook page for review", async ({ page }) => {
  test.skip(!env.TEST_ADMIN_EMAIL || !env.TEST_ADMIN_PASSWORD, 'needs .env.test.local')
  await page.goto('/login')
  await page.getByLabel('Email').fill(env.TEST_ADMIN_EMAIL)
  await page.getByLabel('Password', { exact: true }).fill(env.TEST_ADMIN_PASSWORD)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).not.toHaveURL(/\/login/)
  await page.goto('/admin')
  const review = page.getByRole('region', { name: 'Lore pages' })
  await expect(review.getByRole('listitem')).toHaveCount(25, { timeout: 20_000 })
  await expect(review.getByText(/Pak Hamid's Sea Diary · Page 1/)).toBeVisible()
})
