import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { glide, setCamera, walk } from './camera'
import { bank, enterWorldMs, newPlayerMs, T, type Opt } from './ms'
import { battle, world } from './play'
import { record, shot } from './recorder'

// TikTok videos 11–20 (third brief, Dec 2026): what the earlier clips don't show. Four teenage players on four devices
// (four browser windows, the local dev server with the live room server and the live Supabase project), in the game's
// Malay interface. As in tt-friends, the owner's admin account approves them as their parent so they can add friends,
// and removes them after; the accounts are marked as test accounts (navigator.webdriver).
// - Arjun dresses his hero in the creator and walks out in Greenhaven (video 14).
// - Aina and Hafiz become friends and play a friend duel, filmed on both screens (video 13). Friend duels change no
//   rating and no weekly points, so nothing here reaches the arena leaderboard; Aina then opens the Arena as it is.
// - All four meet in Greenhaven and wave; Aina opens Hafiz's player card and its Report reasons, and sends nothing
//   (videos 12 and 19).
// - Aina wins three battles off camera, then her daily missions and learning streak are filmed (video 18).

const NAMES = ['Aina', 'Hafiz', 'Mei Ling', 'Arjun']

const env: Record<string, string> = {}
for (const f of ['.env.local', '.env.test.local']) {
  for (const line of readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = /^([A-Z_]+)=(.*)$/.exec(line.trim())
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}
const client = (token?: string) =>
  createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    ...(token ? { global: { headers: { Authorization: `Bearer ${token}` } } } : {}),
  })
const admin = client()
const children: string[] = []
test.beforeAll(async () => {
  const { error } = await admin.auth.signInWithPassword({ email: env.TEST_ADMIN_EMAIL, password: env.TEST_ADMIN_PASSWORD })
  if (error) throw error
})
test.afterAll(async () => {
  for (const id of children) await admin.rpc('remove_child', { p_child: id })
})
async function approve(page: Page) {
  const { token, uid } = await page.evaluate(() => {
    const k = Object.keys(localStorage).find((x) => x.startsWith('sb-') && x.endsWith('-auth-token'))!
    const s = JSON.parse(localStorage.getItem(k)!) as { access_token: string; user: { id: string } }
    return { token: s.access_token, uid: s.user.id }
  })
  const { data, error } = await client(token).rpc('request_guardian_code')
  if (error) throw error
  const ok = await admin.rpc('approve_child', { p_code: (data as { code: string }).code, p_confirm: true })
  if (ok.error) throw ok.error
  children.push(uid)
}

/** Answers the duel's question (a choice or true/false, as duels ask), rightly or wrongly, from the question files. */
async function duelAnswer(p: Page, right: boolean) {
  const main = p.locator('main')
  const lead = (await main.locator('p.text-xl').innerText()).trim()
  // Some prompts repeat across the bank with different options: the options on screen pick the right one.
  const shown = new Set((await main.locator('button > bdi').allInnerTexts()).map((s) => s.trim()))
  const isTf = (await main.getByRole('button', { name: new RegExp(`${T('battle.true')}$`) }).count()) > 0
  const q = bank.find((x) => x.prompt.split('\n\n')[0] === lead && (isTf ? x.type === 'true_false' : x.type === 'mcq' && (x.options as Opt[]).every((o) => shown.has(o.text))))
  if (!q) throw new Error(`duel question not in content/questions: ${lead}`)
  if (q.type === 'true_false') {
    const yes = (q.answer === 'true') === right
    await main.getByRole('button', { name: new RegExp(`${yes ? T('battle.true') : T('battle.false')}$`) }).click()
  } else {
    const opts = q.options as Opt[]
    const o = opts.find((x) => (x.id === q.answer) === right)!
    await main.locator('button:has(> bdi)').filter({ has: p.getByText(o.text, { exact: true }) }).first().click()
  }
}

test('tt v11: four players, a friend duel, the arena, the player card, missions', async ({ browser }) => {
  test.setTimeout(2_400_000)
  const pages: Page[] = []
  const year = String(new Date().getFullYear() - 15)
  // Players join as needed: Mei Ling and Arjun only after the duel, whose two screens are filmed at once (with four
  // windows open, Chrome stopped sending frames before the duel ended).
  const join = async (i: number) => {
    const p = await (await browser.newContext({ viewport: null })).newPage()
    await newPlayerMs(p, NAMES[i], { looks: 3 + i, year })
    await approve(p)
    pages.push(p)
    return p
  }
  const a = await join(0)
  const b = await join(1)

  // Aina and Hafiz become friends (off camera; tt-friend-add/accept show it).
  await a.goto('/friends')
  const codeA = (await a.getByRole('region', { name: T('friends.yourCode') }).locator('span.font-mono').innerText()).trim()
  await b.goto('/friends')
  await b.getByLabel(T('friends.codeLabel'), { exact: true }).fill(codeA)
  await b.getByRole('button', { name: T('friends.addButton'), exact: true }).click()
  await a.reload()
  await a.getByRole('button', { name: T('friends.acceptName', { name: NAMES[1] }) }).click({ timeout: 30_000 })
  await expect(a.getByText(T('friends.nowFriends'))).toBeVisible()
  await b.reload()

  // Hafiz challenges Aina; she accepts the pop-up.
  const invite = a.getByRole('alertdialog', { name: T('duels.invite', { name: NAMES[1] }) })
  await a.waitForTimeout(1500)
  await shot(a, 'tt-v13-invite', async () => {
    await a.waitForTimeout(800)
    await b.getByRole('button', { name: T('duels.challenge', { name: NAMES[0] }) }).click()
    await expect(invite).toBeVisible({ timeout: 20_000 })
    await a.waitForTimeout(2000)
    await invite.getByRole('button', { name: T('duels.accept') }).click()
    await expect(a).toHaveURL(/\/duel\//, { timeout: 20_000 })
    await a.waitForTimeout(1500)
  })

  // The duel, on both screens: 3 lives each; round 3 Hafiz misses first. Aina wins 3–1.
  const rounds: [Page, boolean][][] = [[[a, true]], [[b, true]], [[b, false], [a, true]], [[a, true]]]
  await record(a, 'tt-v13-duel-a', () =>
    record(b, 'tt-v13-duel-b', async () => {
      for (const [n, plan] of rounds.entries()) {
        const label = T('duels.round', { n: n + 1 })
        for (const p of [a, b]) await expect(p.getByText(label, { exact: true })).toBeVisible({ timeout: 40_000 })
        for (const p of [a, b]) await expect(p.locator('main p.text-xl')).toBeVisible()
        await a.waitForTimeout(3000) // time to read the question
        for (const [p, right] of plan) {
          await duelAnswer(p, right)
          await a.waitForTimeout(1400)
        }
        await a.waitForTimeout(2000) // the round's result and the answer show
      }
      await expect(a.getByText(T('duels.win'))).toBeVisible({ timeout: 30_000 })
      await a.waitForTimeout(4500)
    }),
  )

  // The Arena as it is: Aina's title and week, "Find an opponent", this week's leaderboard. Nothing is played here.
  await a.goto('/arena')
  await expect(a.getByRole('button', { name: new RegExp(T('duels.find')) })).toBeVisible({ timeout: 30_000 })
  await a.waitForTimeout(1500)
  await shot(a, 'tt-v13-arena', () => a.waitForTimeout(6000))

  const c = await join(2)
  const d = await join(3)

  // Arjun dresses his hero: the creator turns him, then a hairstyle, an outfit and gear, and saves.
  await d.goto('/character')
  const save = d.getByRole('button', { name: T('character.save') })
  await expect(save).toBeVisible({ timeout: 30_000 })
  await d.waitForTimeout(2000)
  const pick = async (tab: string, n: number[]) => {
    await d.getByRole('tab', { name: T(`character.tabs.${tab}`) }).click()
    await d.waitForTimeout(700)
    for (const k of n) {
      await d.getByRole('tabpanel').locator('button[aria-pressed]').nth(k).click()
      await d.waitForTimeout(1100)
    }
  }
  await shot(d, 'tt-v14-edit', async () => {
    await d.waitForTimeout(800)
    await d.getByRole('button', { name: T('character.turn') }).click()
    await d.waitForTimeout(2200)
    await pick('hair', [3, 7, 5])
    await pick('outfit', [2, 4])
    await pick('gear', [1, 3])
    await d.getByRole('button', { name: T('character.turn') }).click()
    await d.waitForTimeout(2200)
    await save.click()
    await d.waitForTimeout(1500)
  })

  // Arjun, dressed, walks out in Greenhaven on his own screen.
  await d.goto('/home')
  await enterWorldMs(d)
  await world(d, 'greenhaven')
  await d.keyboard.down('ArrowDown')
  await d.waitForTimeout(450)
  await d.keyboard.up('ArrowDown')
  await d.waitForTimeout(800)
  await shot(d, 'tt-v14-world', () => glide(d, { tilt: 40, distance: 15, yaw: 0 }, { tilt: 26, distance: 9, yaw: -45 }, 6000))

  // All four in Greenhaven. Only Aina's screen is filmed, so the others render at a quarter of the pixels (four full
  // 3D windows slowed every step to a crawl). Hafiz, Mei Ling and Arjun walk off, then come back to stand round Aina.
  for (const p of [b, c, d]) await p.setViewportSize({ width: 270, height: 480 })
  for (const p of [a, b, c]) {
    await p.goto('/home')
    await enterWorldMs(p)
  }
  await a.goto('/world?weather=leaves')
  await a.waitForFunction(() => ((window as unknown as { __game?: { getState: () => { player: { x: number } } } }).__game?.getState().player.x ?? 0) > 0, null, { timeout: 60_000 })
  await setCamera(a, { tilt: 40, distance: 14, yaw: 0 })
  const tip = a.getByRole('button', { name: T('tutorial.skip') })
  if (await tip.isVisible().catch(() => false)) await tip.click()
  for (const n of NAMES.slice(1)) await expect(a.getByRole('button', { name: T('multiplayer.openCard', { name: n }) })).toBeVisible({ timeout: 60_000 })
  // Out far, back most of the way: each ends a few steps from Aina (left, right, in front).
  const away: [string, number][] = [['ArrowLeft', 1700], ['ArrowRight', 1700], ['ArrowDown', 1500]]
  const back: [string, number][] = [['ArrowRight', 1250], ['ArrowLeft', 1250], ['ArrowUp', 1150]]
  await Promise.all([b, c, d].map((p, i) => walk(p, [away[i]])))
  await a.waitForTimeout(2500)
  await shot(a, 'tt-v12-arrive', async () => {
    await a.waitForTimeout(600)
    await Promise.all([glide(a, { tilt: 40, distance: 14, yaw: 0 }, { tilt: 36, distance: 13, yaw: 25 }, 5000), ...[b, c, d].map((p, i) => p.waitForTimeout(i * 400).then(() => walk(p, [back[i]])))])
    await a.waitForTimeout(1500)
  })
  const emote = async (p: Page, e: string) => {
    await p.getByRole('button', { name: T('multiplayer.emotes') }).click({ timeout: 5000 })
    await p.getByRole('button', { name: T(`multiplayer.emote.${e}`) }).click({ timeout: 5000 })
  }
  await shot(a, 'tt-v12-group', async () => {
    await a.waitForTimeout(500)
    const turn = glide(a, { tilt: 36, distance: 13, yaw: 25 }, { tilt: 32, distance: 12, yaw: -35 }, 7000)
    await emote(b, 'wave')
    await a.waitForTimeout(700)
    await emote(c, 'cheer')
    await a.waitForTimeout(700)
    await emote(d, 'thumbs_up')
    await a.waitForTimeout(700)
    await emote(a, 'wave')
    await a.waitForTimeout(1500)
    await emote(b, 'well_done')
    await emote(c, 'clap')
    await turn
    await a.waitForTimeout(800)
  })

  // Safety, on camera: Hafiz's card has "Hide this player" and "Report"; Report shows its reasons. Nothing is sent.
  await shot(a, 'tt-v19-card', async () => {
    await a.waitForTimeout(800)
    await a.getByRole('button', { name: T('multiplayer.openCard', { name: NAMES[1] }) }).click()
    const card = a.getByRole('dialog', { name: NAMES[1] })
    await expect(card).toBeVisible()
    await a.waitForTimeout(2200)
    await card.getByRole('button', { name: T('multiplayer.report') }).click()
    await expect(card.getByRole('button', { name: T('multiplayer.reason.rude_name') })).toBeVisible()
    await a.waitForTimeout(2500)
    await card.getByRole('button', { name: T('common.close') }).click()
    await a.waitForTimeout(1000)
  })

  // Aina alone: three battles off camera, then today's missions and her learning streak; a finished one is claimed.
  for (const p of [b, c, d]) await p.context().close()
  await world(a, 'greenhaven')
  for (let i = 0; i < 3; i++) await battle(a, `tt-v18-battle-${i}`, { quiet: true })
  await a.goto('/journal')
  await a.getByRole('tab', { name: T('journal.missions'), exact: true }).click()
  await a.waitForTimeout(2500)
  await shot(a, 'tt-v18-missions', async () => {
    await a.waitForTimeout(2500)
    const claim = a.getByRole('button', { name: new RegExp(T('missions.claim')) }).first()
    if (await claim.isEnabled().catch(() => false)) {
      await claim.click()
      await a.waitForTimeout(3000)
    }
    for (let i = 0; i < 5; i++) {
      await a.mouse.wheel(0, 120)
      await a.waitForTimeout(350)
    }
    await a.waitForTimeout(2000)
  })
})
