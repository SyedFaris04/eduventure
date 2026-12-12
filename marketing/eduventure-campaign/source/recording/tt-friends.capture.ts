import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { glide, setCamera, walk } from './camera'
import { answerRight, enterWorldMs, newPlayerMs, T } from './ms'
import { record, shot } from './recorder'

// TikTok series, playing with a friend: two teenage players on two devices (two browser windows, the local dev server
// with the live room server and the live Supabase project), in the game's Malay interface. Guests can't add friends,
// so, as in tests/e2e/coop.spec.ts, the owner's admin account approves both as their parent, and removes them after.
// They add each other by friend code, chat, form a party, meet in the world and wave, and beat the Greenhaven Guardian
// together. All of it is the real game; the accounts are marked as test accounts (navigator.webdriver).

const A = 'Aina'
const B = 'Hafiz'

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

async function friendCode(page: Page) {
  await page.goto('/friends')
  return (await page.getByRole('region', { name: T('friends.yourCode') }).locator('span.font-mono').innerText()).trim()
}
const openBoss = (page: Page) => page.evaluate(() => (window as unknown as { __game: { setState: (s: object) => void } }).__game.setState({ boss: 'guardian' }))
const fight = (page: Page) => page.locator('section[role=dialog]')

test('tt friends: two players, friends, chat, party, the Guardian together', async ({ browser }) => {
  test.setTimeout(1_500_000)
  const a = await (await browser.newContext({ viewport: null })).newPage()
  const b = await (await browser.newContext({ viewport: null })).newPage()
  const year = String(new Date().getFullYear() - 15)
  await newPlayerMs(a, A, { looks: 3, year })
  await newPlayerMs(b, B, { looks: 4, year })
  await approve(a)
  await approve(b)

  // Hafiz types Aina's friend code; Aina accepts the request.
  const codeA = await friendCode(a)
  await friendCode(b)
  await b.waitForTimeout(1500)
  await shot(b, 'tt-friend-add', async () => {
    await b.waitForTimeout(800)
    await b.getByLabel(T('friends.codeLabel'), { exact: true }).pressSequentially(codeA, { delay: 110 })
    await b.waitForTimeout(500)
    await b.getByRole('button', { name: T('friends.addButton'), exact: true }).click()
    await expect(b.getByRole('status')).toBeVisible()
    await b.waitForTimeout(2500)
  })
  await a.goto('/friends')
  await expect(a.getByRole('button', { name: T('friends.acceptName', { name: B }) })).toBeVisible({ timeout: 30_000 })
  await a.waitForTimeout(1500)
  await shot(a, 'tt-friend-accept', async () => {
    await a.waitForTimeout(1200)
    await a.getByRole('button', { name: T('friends.acceptName', { name: B }) }).click()
    await expect(a.getByText(T('friends.nowFriends'))).toBeVisible()
    await a.waitForTimeout(3000)
  })

  // A short chat: Aina writes, Hafiz answers, Aina sees it arrive.
  await b.goto('/friends')
  await a.getByRole('button', { name: T('friends.chatWith', { name: B }) }).click()
  await a.waitForTimeout(1500)
  await shot(a, 'tt-chat', async () => {
    await a.waitForTimeout(800)
    await a.getByLabel(T('friends.typeHere')).pressSequentially('Jom lawan Penjaga sama-sama!', { delay: 70 })
    await a.waitForTimeout(400)
    await a.getByRole('button', { name: T('friends.send') }).click()
    await b.getByRole('button', { name: T('friends.chatWith', { name: A }) }).click()
    await expect(b.getByText('Jom lawan Penjaga sama-sama!')).toBeVisible({ timeout: 20_000 })
    await b.getByLabel(T('friends.typeHere')).fill('Jom! Saya dah sedia!')
    await b.getByRole('button', { name: T('friends.send') }).click()
    await expect(a.getByText('Jom! Saya dah sedia!')).toBeVisible({ timeout: 30_000 })
    await a.waitForTimeout(2500)
  })
  await a.keyboard.press('Escape')
  await b.keyboard.press('Escape')

  // Aina invites Hafiz to a party; Hafiz accepts the pop-up.
  await a.waitForTimeout(800)
  await shot(b, 'tt-party-invite', async () => {
    await b.waitForTimeout(600)
    await a.getByRole('button', { name: T('party.inviteFriend', { name: B }) }).click()
    const invite = b.getByRole('alertdialog', { name: T('party.invite', { name: A }) })
    await expect(invite).toBeVisible({ timeout: 20_000 })
    await b.waitForTimeout(1800)
    await invite.getByRole('button', { name: T('party.accept') }).click()
    await b.waitForTimeout(1500)
  })

  // Both on Greenhaven: Hafiz walks up and waves, Aina waves back.
  await a.goto('/home')
  await b.goto('/home')
  await enterWorldMs(a)
  await enterWorldMs(b)
  for (const p of [a, b]) await setCamera(p, { tilt: 40, distance: 14, yaw: 0 })
  await expect(a.getByRole('button', { name: T('multiplayer.openCard', { name: B }) })).toBeVisible({ timeout: 60_000 })
  await walk(b, [['ArrowDown', 1100], ['ArrowLeft', 500]])
  await a.waitForTimeout(2500)
  await shot(a, 'tt-meet', async () => {
    await a.waitForTimeout(600)
    await Promise.all([glide(a, { tilt: 40, distance: 14, yaw: 0 }, { tilt: 36, distance: 12, yaw: 30 }, 5000), walk(b, [['ArrowUp', 900], ['ArrowRight', 400]])])
    await b.getByRole('button', { name: T('multiplayer.emotes') }).click({ timeout: 5000 })
    await b.getByRole('button', { name: T('multiplayer.emote.wave') }).click({ timeout: 5000 })
    await expect(a.getByRole('status', { name: T('multiplayer.emote.wave') })).toBeVisible({ timeout: 10_000 }).catch(() => undefined)
    await a.waitForTimeout(1200)
    await a.getByRole('button', { name: T('multiplayer.emotes') }).click({ timeout: 5000 })
    await a.getByRole('button', { name: T('multiplayer.emote.wave') }).click({ timeout: 5000 })
    await a.waitForTimeout(2500)
  })

  // The Greenhaven Guardian, together: Aina chooses, Hafiz joins, Aina starts; both answer until it falls.
  const victory = a.getByText(T('boss.victory'))
  await record(a, 'tt-boss', async () => {
    await openBoss(a)
    await a.waitForTimeout(1800)
    await a.getByRole('button', { name: T('coop.together') }).click()
    const join = b.getByRole('alertdialog', { name: T('coop.joinPrompt', { name: A, boss: T('boss.name') }) })
    await expect(join).toBeVisible({ timeout: 20_000 })
    await join.getByRole('button', { name: T('coop.join') }).click()
    await expect(a.getByRole('button', { name: T('coop.start') })).toBeEnabled({ timeout: 20_000 })
    await a.waitForTimeout(1500)
    await a.getByRole('button', { name: T('coop.start') }).click()
    for (let i = 0; i < 40 && !(await victory.isVisible()); i++) {
      for (const p of [b, a]) {
        if (await victory.isVisible()) break
        const cont = fight(p).getByRole('button', { name: T('battle.continue') })
        if (await cont.isVisible().catch(() => false)) {
          await p.waitForTimeout(p === a ? 1400 : 200)
          await cont.click({ timeout: 3000 }).catch(() => undefined)
          continue
        }
        if (await fight(p).locator('p.text-xl').isVisible().catch(() => false)) {
          await p.waitForTimeout(p === a ? 1500 : 300) // Aina's screen is the one on camera: time to read
          await answerRight(p).catch(() => undefined)
          await p.waitForTimeout(p === a ? 1500 : 300)
        }
      }
      await a.waitForTimeout(300)
    }
    await expect(victory).toBeVisible({ timeout: 30_000 })
    await a.waitForTimeout(4500)
  })
})
