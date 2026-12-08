import { readFileSync } from 'node:fs'
import { expect, test, type Locator, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { createClient } from '@supabase/supabase-js'
import { answerCorrectly, enterWorld, expectFits, newPlayer, place, type GameState } from './helpers'

// Parties and the team boss fight (decision #95) on two devices: two teenage players (approved by a parent, here the
// owner's admin account) become friends by code, form a party, see each other, follow the leader, say a line, and
// fight the Guardian together; one phone reloads mid-fight and comes back to it. Runs in npm run test:e2e:mp.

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

const SIZES = [
  { width: 740, height: 360 },
  { width: 640, height: 300 },
  { width: 844, height: 390 },
]
const client = (token?: string) =>
  createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    ...(token ? { global: { headers: { Authorization: `Bearer ${token}` } } } : {}),
  })
const admin = ready ? client() : null
const children: string[] = []

test.beforeAll(async () => {
  if (!admin) return
  const { error } = await admin.auth.signInWithPassword({ email: env.TEST_ADMIN_EMAIL, password: env.TEST_ADMIN_PASSWORD })
  if (error) throw error
})
test.afterAll(async () => {
  for (const id of children) await admin?.rpc('remove_child', { p_child: id })
})

/** The player's parent (the admin account) approves them, as the parent link would. */
async function approve(page: Page) {
  const { token, uid } = await page.evaluate(() => {
    const k = Object.keys(localStorage).find((x) => x.startsWith('sb-') && x.endsWith('-auth-token'))!
    const s = JSON.parse(localStorage.getItem(k)!) as { access_token: string; user: { id: string } }
    return { token: s.access_token, uid: s.user.id }
  })
  const { data, error } = await client(token).rpc('request_guardian_code')
  if (error) throw error
  const ok = await admin!.rpc('approve_child', { p_code: (data as { code: string }).code, p_confirm: true })
  if (ok.error) throw ok.error
  children.push(uid)
}

async function friendCode(page: Page) {
  await page.goto('/friends')
  return (await page.getByRole('region', { name: 'Your friend code' }).locator('span.font-mono').innerText()).trim()
}

async function audit(page: Page, name: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).exclude('canvas').analyze()
  const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id} (${v.impact}): ${v.help}`)
  expect.soft(bad, `${name}: accessibility problems`).toEqual([])
}

/** At each phone size held sideways: no page scroll, the panel fully on screen, and its body shows everything. */
async function fitsSideways(page: Page, name: string, panel: Locator, { body = true } = {}) {
  const desk = page.viewportSize()!
  for (const size of SIZES) {
    await page.setViewportSize(size)
    const at = `${name} at ${size.width} × ${size.height}`
    await expectFits(page, at, { boxes: false }) // the HUD's round picture crops on purpose; the panel is checked below
    await expect.soft(panel, at).toBeInViewport({ ratio: 1 })
    if (body) {
      // The boss column (team, feed and every button) shows everything; the question column scrolls a long
      // question with its feedback, as the solo boss fight does.
      const spill = await panel.locator('header').evaluate((h) => h.scrollHeight - h.clientHeight)
      expect.soft(spill, `${at}: the boss column spills ${spill}px`).toBeLessThanOrEqual(1)
      await expect.soft(panel.getByRole('button', { name: 'Continue' }), at).toBeInViewport({ ratio: 1 })
      const cut = await panel.locator('header ol li').evaluateAll((ls) => ls.filter((l) => l.scrollWidth > l.clientWidth).map((l) => l.textContent))
      expect.soft(cut, `${at}: round names cut off`).toEqual([])
    }
    await page.screenshot({ path: `test-results/coop-${name.replace(/\W+/g, '-')}-${size.width}x${size.height}.png` })
  }
  await page.setViewportSize(desk)
  await audit(page, name)
}

const openBoss = (page: Page) => page.evaluate(() => (window as unknown as { __game: { setState: (s: object) => void } }).__game.setState({ boss: 'guardian' }))
const fight = (page: Page) => page.locator('section[role=dialog]')

test('two friends party up, follow the leader, and beat the Guardian together', async ({ browser }) => {
  test.setTimeout(600_000)
  const year = String(new Date().getFullYear() - 15)
  const leadCtx = await browser.newContext()
  const palCtx = await browser.newContext()
  const lead = await leadCtx.newPage()
  let pal = await palCtx.newPage()
  await newPlayer(lead, { year, name: 'Party Lead' })
  await newPlayer(pal, { year, name: 'Party Pal' })
  await approve(lead)
  await approve(pal)

  // Friends by code (each adds the other: friends).
  const leadCode = await friendCode(lead)
  const palCode = await friendCode(pal)
  await pal.getByLabel("Friend's code").fill(leadCode)
  await pal.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(pal.getByRole('status')).toBeVisible()
  await lead.getByLabel("Friend's code").fill(palCode)
  await lead.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(lead.getByText("You're friends now!")).toBeVisible()

  // Lead invites Pal from Friends; Pal accepts the pop-up (checked on a phone held sideways first).
  await lead.getByRole('button', { name: 'Invite Party Pal to your party' }).click()
  await expect(lead.getByText('Invitation sent to Party Pal')).toBeVisible()
  const invite = pal.getByRole('alertdialog', { name: 'Party Lead invites you to a party' })
  await expect(invite).toBeVisible({ timeout: 15_000 })
  await fitsSideways(pal, 'party invitation', invite, { body: false })
  await invite.getByRole('button', { name: 'Accept' }).click()

  // Both on Greenhaven, each sees the other.
  await lead.goto('/home')
  await pal.goto('/home')
  await enterWorld(lead)
  await enterWorld(pal)
  await expect(lead.getByRole('button', { name: 'Party Pal: options' })).toBeVisible({ timeout: 45_000 })
  await expect(pal.getByRole('button', { name: 'Party Lead: options' })).toBeVisible()

  // Pal is on Science Island; Go to leader sails back to Greenhaven.
  await pal.evaluate(() => (window as unknown as { __place: { setState: (s: object) => void } }).__place.setState({ place: 'science_island', arriving: true, resumeAt: null }))
  await pal.waitForFunction(() => ((window as unknown as { __game: { getState: () => GameState } }).__game.getState().player.x ?? 0) > 0, null, { timeout: 30_000 })
  await pal.getByRole('button', { name: 'Party (2)' }).click()
  const panel = pal.getByRole('dialog', { name: 'Party' })
  await expect(panel.getByText('Greenhaven Kampung')).toBeVisible({ timeout: 15_000 }) // the leader's island
  await fitsSideways(pal, 'party panel', panel, { body: false })
  await panel.getByRole('button', { name: 'Go to leader' }).click()
  await pal.waitForFunction(() => (window as unknown as { __place: { getState: () => { place: string } } }).__place.getState().place === 'greenhaven', null, { timeout: 60_000 })
  expect(await place(pal)).toBe('greenhaven')
  await pal.waitForFunction(() => ((window as unknown as { __game: { getState: () => GameState } }).__game.getState().player.x ?? 0) > 0, null, { timeout: 30_000 })

  // A party line.
  await lead.getByRole('button', { name: 'Party (2)' }).click()
  const leadPanel = lead.getByRole('dialog', { name: 'Party' })
  await leadPanel.getByRole('group', { name: 'Party lines' }).getByRole('button', { name: 'Ready!' }).click()
  // The leader's party shows Pal back on Greenhaven before they go to the boss.
  await expect(leadPanel.getByRole('listitem').filter({ hasText: 'Party Pal' })).toContainText('Greenhaven Kampung', { timeout: 45_000 })
  await lead.keyboard.press('Escape')
  await expect(pal.getByRole('status').filter({ hasText: 'Party Lead: Ready!' })).toBeVisible({ timeout: 45_000 }) // two 3D pages on a software renderer make polls late

  // The Guardian, together: Lead chooses, Pal joins, Lead starts.
  await openBoss(lead)
  await lead.getByRole('button', { name: 'Fight together' }).click()
  const join = pal.getByRole('alertdialog', { name: 'Party Lead is fighting the Greenhaven Guardian' })
  await expect(join).toBeVisible({ timeout: 15_000 })
  await fitsSideways(pal, 'join prompt', join, { body: false })
  await join.getByRole('button', { name: 'Join' }).click()
  await expect(lead.getByRole('button', { name: 'Start' })).toBeEnabled({ timeout: 15_000 })
  await lead.getByRole('button', { name: 'Start' }).click()

  // Pal hits the boss; Lead sees it within 3 seconds.
  await expect(fight(pal).locator('p.text-xl')).toBeVisible({ timeout: 15_000 })
  await answerCorrectly(pal)
  await expect(lead.getByRole('img', { name: 'Boss health: 3 of 4' })).toBeVisible({ timeout: 3_000 })
  await fitsSideways(pal, 'team fight', fight(pal))
  await fight(pal).getByRole('button', { name: 'Continue' }).click()
  await answerCorrectly(pal)

  // Pal's phone reloads mid-fight: the fight reopens with a question.
  await pal.close()
  pal = await palCtx.newPage()
  await pal.goto('/world')
  await expect(fight(pal).locator('p.text-xl')).toBeVisible({ timeout: 45_000 })

  // Lead answers until the boss falls.
  for (let i = 0; i < 30; i++) {
    const done = await lead.getByText('The Guardian bows!').isVisible()
    if (done) break
    await expect(fight(lead).locator('p.text-xl')).toBeVisible({ timeout: 15_000 })
    await answerCorrectly(lead)
    const cont = fight(lead).getByRole('button', { name: 'Continue' })
    if (await cont.isVisible()) await cont.click()
  }
  await expect(lead.getByText('The Guardian bows!')).toBeVisible()
  await expect(lead.getByText('+150 XP')).toBeVisible()
  await expect(pal.getByText('You needed 3 right answers to share the win')).toBeVisible({ timeout: 15_000 })
  await lead.screenshot({ path: 'test-results/coop-lead.png' })
  await pal.screenshot({ path: 'test-results/coop-pal.png' })
})
