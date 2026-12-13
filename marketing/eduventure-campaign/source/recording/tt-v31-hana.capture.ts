import { expect, test, type Browser, type Page } from '@playwright/test'
import { glide, setCamera, walk, walkTo, type Cam } from './camera'
import { duelAnswer } from './duel'
import { approve, releaseChildren, signInAdmin } from './guardian'
import { BUILD, CHESTS, closeDialog, gather, HOME, near, panel, place } from './island'
import { answerRight, enterWorldMs, newPlayerMs, state, T } from './ms'
import { battle, CLASSIC, level, PLAY, rpc, sailTo, tap, world } from './play'
import { shot } from './recorder'
import { SHOW_TOUCHES } from './touch'

// TikTok videos 31–40 (fifth brief, Dec 2026): one new hero, Hana, in every gameplay shot of the series (the brief:
// "keep the same character design throughout each video"; she never changes clothes or wears a reward), with her
// friend Ravi. Local dev server with the live Supabase project and room server, Malay interface. Both are 15-year-old
// test accounts (navigator.webdriver) approved by the owner's admin account as their parent, so they can be friends;
// the link is removed after (guardian.ts).
// - Her island in order (video 34): empty, a Pondok and a path, the lumber camp built, its wood collected, the camp
//   upgraded (the same close view before and after), a garden, then the Malaysian pieces; a still of the same view
//   after each stage. Materials come off camera from real Greenhaven nodes through the game's own harvest call, gold
//   from the 15 treasure chests and her battles (as tt-v21-hero).
// - Greenhaven in clear weather and in rain from the same place and the same camera move (the game's ?weather=
//   switch; Greenhaven's own cycle is clear, leaves, clear, rain), its butterflies, Hana walking and waving close up.
// - Battles in her four subjects (Matematik, Sains, Bahasa Inggeris, Pengetahuan Am) for the quiz of video 35.
// - Ravi adds her by friend code, she accepts; a friend duel on both screens (no rating changes); the Arena as it is;
//   a party, meeting and walking together, and the Greenhaven Guardian beaten together.
// - Her journal, missions, Home and the feedback form (filled in, never sent); the same hero on a computer and on a
//   phone held sideways.

const HERO = 'Hana'
const FRIEND = 'Ravi'
const LUMBER = { x: 4.5, y: 3.5 } // the lumber camp's plot on My island
const CAMP: Cam = { tilt: 40, distance: 12, yaw: 25 } // close on the camp: the same view before and after each change
const AIR_A: Cam = { tilt: 60, distance: 34, yaw: -35 }
const AIR_B: Cam = { tilt: 50, distance: 26, yaw: 25 }
const CLOSE_A: Cam = { tilt: 30, distance: 10, yaw: -25 }
const CLOSE_B: Cam = { tilt: 26, distance: 9, yaw: 20 }
// Stage by stage, in the order they are built (tiles checked for tt-v21-hero; the last row is tried, not assumed).
const STAGE1 = [['house', 'house_pondok', 13, 22], ['paths', 'path_stones', 14, 24], ['paths', 'path_stones', 14, 25]] as const
const STAGE2 = [
  ['garden', 'bunga_raya', 12, 24], ['garden', 'bush_round', 15, 22], ['garden', 'sunflower', 12, 25],
  ['trees', 'tree_coconut', 11, 23], ['trees', 'tree_banana', 16, 22], ['lights', 'pelita', 13, 24], ['lights', 'pelita', 15, 24],
] as const
const STAGE3 = [
  ['malaysian', 'wau_stand', 16, 24], ['malaysian', 'congkak_table', 13, 26], ['trees', 'tree_rambutan', 11, 25],
  ['trophies', 'trophy_guardian', 12, 26], ['house', 'house_kampung', 17, 20],
] as const

const pause = (p: Page, ms: number) => p.waitForTimeout(ms)
const tips = async (p: Page) => {
  for (let i = 0; i < 4; i++) await p.getByRole('button', { name: T('tutorial.gotIt'), exact: true }).click({ timeout: 2500 }).catch(() => undefined)
}
const emote = async (p: Page, e: string) => {
  await p.getByRole('button', { name: T('multiplayer.emotes') }).click({ timeout: 5000 })
  await p.getByRole('button', { name: T(`multiplayer.emote.${e}`) }).click({ timeout: 5000 })
}
const ready = (p: Page) => p.waitForFunction(() => ((window as unknown as { __game?: { getState: () => { player: { x: number } } } }).__game?.getState().player.x ?? 0) > 0, null, { timeout: 60_000 })
/** The same place with one weather (the game's own check switch), faded in. */
async function sky(p: Page, weather: string) {
  await p.goto(`/world?weather=${weather}`)
  await ready(p)
  await tips(p)
  await pause(p, 4000) // the weather fades in over 3 s
}
const where = async (p: Page) => (await state(p)).player
const dist = (p: { x: number; y: number }, q: { x: number; y: number }) => Math.hypot(p.x - q.x, p.y - q.y)
async function goNear(p: Page, to: { x: number; y: number }) {
  for (let i = 0; i < 8 && !(await near(p, to)); i++) {
    await tap(p, { x: to.x + 0.5, y: to.y + 0.5 })
    await pause(p, 2500)
  }
}
/** One item; a tile that turns out blocked is logged and skipped, so the rest of the stage still goes down. */
async function tryPlace(p: Page, [tab, item, x, y]: readonly [string, string, number, number]) {
  await place(p, tab, item, x, y).catch((e: Error) => console.warn(`not placed ${item} at ${x},${y}: ${e.message.split('\n')[0]}`))
}
async function build(p: Page, name: string, items: readonly (readonly [string, string, number, number])[]) {
  await p.getByRole('button', { name: T('island.build'), exact: true }).click()
  await expect(panel(p)).toBeVisible()
  await setCamera(p, BUILD)
  await pause(p, 2000)
  await shot(p, name, async () => {
    for (const it of items) await tryPlace(p, it)
    await pause(p, 800)
  })
  await panel(p).getByRole('button', { name: T('island.done') }).click()
  await pause(p, 1500)
}
/** The same island view after each stage: the hero stands at HOME, the camera doesn't move. */
async function still(p: Page, name: string) {
  await setCamera(p, BUILD)
  await pause(p, 2000)
  await shot(p, name, () => pause(p, 4500))
}
const sameHero = async (browser: Browser, from: Page, options: object) =>
  (await browser.newContext({ storageState: await from.context().storageState(), locale: 'ms-MY', ...options })).newPage()
const openBoss = (p: Page) => p.evaluate(() => (window as unknown as { __game: { setState: (s: object) => void } }).__game.setState({ boss: 'guardian' }))
const fight = (p: Page) => p.locator('section[role=dialog]')

test.beforeAll(signInAdmin)
test.afterAll(releaseChildren)

test('tt v31: Hana, her island from empty, the weather, four subjects, a friend, a duel, the Guardian', async ({ browser }) => {
  test.setTimeout(5_400_000)
  const a = await (await browser.newContext({ viewport: null, locale: 'ms-MY' })).newPage()
  const year = String(new Date().getFullYear() - 15)
  await newPlayerMs(a, HERO, {
    looks: 6,
    year,
    pickSubjects: async () => {
      for (const s of [/^(Mathematics|Matematik)$/, /^(Science|Sains)$/, /^(English|Bahasa Inggeris)$/, /^(General Knowledge|Pengetahuan Am)$/])
        await a.getByRole('button', { name: s }).click({ timeout: 5000 }).catch(() => console.warn(`no subject button ${s}`))
    },
  })
  await approve(a)
  await enterWorldMs(a)
  await tips(a)
  await world(a, 'greenhaven')

  // ── Off camera: what a few sessions would earn ──
  for (const [p_place, p_x, p_y] of CHESTS) await rpc(a, 'open_chest', { p_place, p_x, p_y })
  await gather(a, 'harvest_tree', 47)
  await gather(a, 'harvest_rock', 31)
  await gather(a, 'herb', 16)
  await battle(a, 'tt-v35-battle-1', { levelUpAs: 'tt-v35-levelup' })
  await battle(a, 'tt-v35-battle-2', { levelUpAs: 'tt-v35-levelup' })
  console.log(`level before the island: ${await level(a)}`)

  // ── Her island, part one: empty, a Pondok and a path, the lumber camp ──
  await sailTo(a, 'my_island', 'tt-v34-sail')
  await tips(a)
  await setCamera(a, CLASSIC)
  await goNear(a, HOME)
  await still(a, 'tt-v34-s0')
  await build(a, 'tt-v34-build-1', STAGE1)
  await still(a, 'tt-v34-s1')
  await setCamera(a, CLASSIC)
  await walkTo(a, LUMBER, 'building', 'lumber_camp')
  await setCamera(a, CAMP)
  await pause(a, 2500)
  await shot(a, 'tt-v34-plot', () => pause(a, 3500))
  const lumber = a.getByRole('dialog', { name: T('production.name.lumber_camp') })
  await shot(a, 'tt-v34-camp', async () => {
    await pause(a, 600)
    await a.keyboard.press('e')
    await expect(lumber).toBeVisible()
    await pause(a, 2200)
    await lumber.getByRole('button', { name: new RegExp(T('production.build', { gold: '\\d+' })) }).click()
    await expect(lumber.getByRole('button', { name: new RegExp(T('production.upgrade')) })).toBeVisible()
    await pause(a, 2500)
    await closeDialog(a, T('production.name.lumber_camp'), T('common.close'))
    await pause(a, 2500)
  })
  const built = Date.now() // 6 wood an hour at level 1: 20 minutes on, 2 are ready
  await sailTo(a, 'greenhaven')

  // ── Greenhaven: clear, then rain from the same place with the same move; details close up ──
  await sky(a, 'clear')
  const FAR: Cam = { tilt: 58, distance: 34, yaw: -30 }
  await setCamera(a, FAR)
  await pause(a, 2000)
  await shot(a, 'tt-v31-push', () => glide(a, FAR, { tilt: 26, distance: 9, yaw: 20 }, 7000))
  await setCamera(a, AIR_A)
  await pause(a, 2000)
  await shot(a, 'tt-v33-clear', () => glide(a, AIR_A, AIR_B, 8000))
  await setCamera(a, CLOSE_A)
  await pause(a, 2000)
  await shot(a, 'tt-v37-clear', () => glide(a, CLOSE_A, CLOSE_B, 6000))
  const spot = await where(a)
  await sky(a, 'rain')
  console.log(`clear at ${JSON.stringify(spot)}, rain at ${JSON.stringify(await where(a))}`)
  await setCamera(a, AIR_A)
  await pause(a, 2000)
  await shot(a, 'tt-v33-rain', () => glide(a, AIR_A, AIR_B, 8000))
  await setCamera(a, CLOSE_A)
  await pause(a, 2000)
  await shot(a, 'tt-v37-rain', () => glide(a, CLOSE_A, CLOSE_B, 6000))
  await sky(a, 'leaves')
  await setCamera(a, CLOSE_B)
  await pause(a, 1500)
  await shot(a, 'tt-v33-leaves', () => glide(a, CLOSE_B, { tilt: 34, distance: 13, yaw: 60 }, 6000))

  // Butterflies live over flower tiles (livelyMotion.butterflyHomes): stand by the nearest ones.
  await sky(a, 'clear')
  const homes = await a.evaluate(async () => {
    const { placeMap } = (await import('/src/game/placeMaps.ts' as string)) as { placeMap: (id: string) => Promise<unknown> }
    const { butterflyHomes } = (await import('/src/world3d/livelyMotion.ts' as string)) as { butterflyHomes: (m: unknown) => { x: number; z: number }[] }
    return butterflyHomes(await placeMap('greenhaven')).map((h) => ({ x: h.x, y: h.z }))
  })
  const me = await where(a)
  const fly = homes.sort((p, q) => dist(p, me) - dist(q, me))[0]
  if (fly) {
    await setCamera(a, CLASSIC)
    for (let i = 0; i < 10 && dist(await where(a), fly) > 2.2; i++) {
      await tap(a, { x: fly.x + 1.2, y: fly.y + 1 })
      await pause(a, 2500)
    }
    console.log(`butterflies at ${JSON.stringify(fly)}, hero at ${JSON.stringify(await where(a))}`)
    await setCamera(a, { tilt: 30, distance: 8, yaw: 0 })
    await pause(a, 2500)
    await shot(a, 'tt-v37-butterflies', () => glide(a, { tilt: 30, distance: 8, yaw: 0 }, { tilt: 24, distance: 6.5, yaw: 45 }, 7000))
  }
  await setCamera(a, { tilt: 24, distance: 7, yaw: 30 })
  await pause(a, 1500)
  await shot(a, 'tt-v37-walk', () => walk(a, [['ArrowLeft', 1800], ['ArrowDown', 1500], ['ArrowRight', 1500]]))
  await shot(a, 'tt-v37-emote', async () => {
    await pause(a, 700)
    for (const e of ['wave', 'cheer', 'clap']) {
      await emote(a, e).catch(() => undefined)
      await pause(a, 2300)
    }
  })
  await setCamera(a, PLAY)
  await pause(a, 1200)
  await shot(a, 'tt-v31-walk', () => Promise.all([glide(a, PLAY, { tilt: 44, distance: 18, yaw: 35 }, 6500), walk(a, [['ArrowUp', 2200], ['ArrowLeft', 1800], ['ArrowUp', 1500]])]))
  // Facing the camera as it pulls away over the village; then walking off and looking out as the camera rises.
  await a.keyboard.down('ArrowDown')
  await pause(a, 450)
  await a.keyboard.up('ArrowDown')
  await setCamera(a, { tilt: 22, distance: 7, yaw: 20 })
  await pause(a, 2000)
  await shot(a, 'tt-v31-reveal', () => glide(a, { tilt: 22, distance: 7, yaw: 20 }, { tilt: 58, distance: 34, yaw: -30 }, 9000))
  await setCamera(a, PLAY)
  await walk(a, [['ArrowUp', 900]])
  await setCamera(a, { tilt: 14, distance: 6, yaw: 0 })
  await pause(a, 2000)
  await shot(a, 'tt-v40-horizon', () => glide(a, { tilt: 14, distance: 6, yaw: 0 }, { tilt: 30, distance: 18, yaw: 10 }, 8000))

  // ── Battles in her four subjects ──
  await world(a, 'greenhaven')
  for (let i = 3; i <= 6; i++) await battle(a, `tt-v35-battle-${i}`, { levelUpAs: 'tt-v35-levelup', missFirst: i === 6 })

  // ── Ravi: friends by code, a friend duel, the Arena, a party, meeting, the Guardian together ──
  const b = await (await browser.newContext({ viewport: null, locale: 'ms-MY' })).newPage()
  await newPlayerMs(b, FRIEND, { looks: 4, year })
  await approve(b)
  await a.goto('/friends')
  const yours = a.getByRole('region', { name: T('friends.yourCode') })
  await expect(yours).toBeVisible({ timeout: 30_000 })
  await pause(a, 1500)
  await shot(a, 'tt-v36-code', () => pause(a, 4000))
  const codeA = (await yours.locator('span.font-mono').innerText()).trim()
  await b.goto('/friends')
  await pause(b, 2000)
  await shot(b, 'tt-v36-add', async () => {
    await pause(b, 800)
    await b.getByLabel(T('friends.codeLabel'), { exact: true }).pressSequentially(codeA, { delay: 110 })
    await pause(b, 500)
    await b.getByRole('button', { name: T('friends.addButton'), exact: true }).click()
    await expect(b.getByRole('status')).toBeVisible()
    await pause(b, 2500)
  })
  await a.reload()
  const accept = a.getByRole('button', { name: T('friends.acceptName', { name: FRIEND }) })
  await expect(accept).toBeVisible({ timeout: 30_000 })
  await pause(a, 1500)
  await shot(a, 'tt-v36-accept', async () => {
    await pause(a, 1200)
    await accept.click()
    await expect(a.getByText(T('friends.nowFriends'))).toBeVisible()
    await pause(a, 3000)
  })
  await b.reload()

  // Ravi challenges Hana; she accepts. The duel on both screens: 3 lives each; round 3 Ravi misses first; she wins 3–1.
  const invite = a.getByRole('alertdialog', { name: T('duels.invite', { name: FRIEND }) })
  await pause(a, 1500)
  await shot(a, 'tt-v38-invite', async () => {
    await pause(a, 800)
    await b.getByRole('button', { name: T('duels.challenge', { name: HERO }) }).click()
    await expect(invite).toBeVisible({ timeout: 20_000 })
    await pause(a, 2000)
    await invite.getByRole('button', { name: T('duels.accept') }).click()
    await expect(a).toHaveURL(/\/duel\//, { timeout: 20_000 })
    await pause(a, 1500)
  })
  const rounds: [Page, boolean][][] = [[[a, true]], [[b, true]], [[b, false], [a, true]], [[a, true]]]
  await shot(a, 'tt-v38-duel-a', () =>
    shot(b, 'tt-v38-duel-b', async () => {
      for (const [n, plan] of rounds.entries()) {
        const label = T('duels.round', { n: n + 1 })
        for (const p of [a, b]) await expect(p.getByText(label, { exact: true })).toBeVisible({ timeout: 40_000 })
        for (const p of [a, b]) await expect(p.locator('main p.text-xl')).toBeVisible()
        await pause(a, 3000) // time to read the question
        for (const [p, right] of plan) {
          await duelAnswer(p, right)
          await pause(a, 1400)
        }
        await pause(a, 2000) // the round's result and the answer show
      }
      await expect(a.getByText(T('duels.win'))).toBeVisible({ timeout: 30_000 })
      await pause(a, 4500)
    }),
  )
  // The Arena as it is: her title and week, "Cari lawan", this week's leaderboard. Nothing is played here.
  await a.goto('/arena')
  await expect(a.getByRole('button', { name: new RegExp(T('duels.find')) })).toBeVisible({ timeout: 30_000 })
  await pause(a, 1500)
  await shot(a, 'tt-v38-arena', () => pause(a, 6000))

  // A party: Hana invites Ravi from her friends list; his screen shows the invite.
  await a.goto('/friends')
  await b.goto('/friends')
  await pause(a, 2500)
  await shot(b, 'tt-v36-party', async () => {
    await pause(b, 600)
    await a.getByRole('button', { name: T('party.inviteFriend', { name: FRIEND }) }).click()
    const ask = b.getByRole('alertdialog', { name: T('party.invite', { name: HERO }) })
    await expect(ask).toBeVisible({ timeout: 20_000 })
    await pause(b, 1800)
    await ask.getByRole('button', { name: T('party.accept') }).click()
    await pause(b, 1500)
  })

  // Both in Greenhaven: Ravi walks over (off camera until he's close), they wave, then walk on together.
  await world(a, 'greenhaven')
  await world(b, 'greenhaven')
  await tips(a)
  await tips(b)
  await setCamera(a, { tilt: 40, distance: 14, yaw: 0 })
  await setCamera(b, CLASSIC)
  const gap = async () => dist(await where(a), await where(b))
  for (let i = 0; i < 20 && (await gap()) > 7; i++) {
    const at = await where(a)
    await tap(b, { x: at.x + 4, y: at.y + 4 })
    await pause(b, 2500)
  }
  await expect(a.getByRole('button', { name: T('multiplayer.openCard', { name: FRIEND }) })).toBeVisible({ timeout: 60_000 })
  await pause(a, 2500)
  await shot(a, 'tt-v36-meet', async () => {
    await pause(a, 800)
    const turn = glide(a, { tilt: 40, distance: 14, yaw: 0 }, { tilt: 34, distance: 12, yaw: 30 }, 7000)
    const at = await where(a)
    await tap(b, { x: at.x + 1.6, y: at.y + 1.2 })
    await pause(a, 3200)
    await emote(b, 'wave')
    await pause(a, 900)
    await emote(a, 'wave')
    await pause(a, 1500)
    await emote(b, 'thumbs_up')
    await turn
    await pause(a, 1000)
  })
  await shot(a, 'tt-v36-walk', async () => {
    const lead = walk(a, [['ArrowRight', 2200], ['ArrowUp', 1800]])
    const follow = (async () => {
      for (let i = 0; i < 4; i++) {
        const at = await where(a)
        await tap(b, { x: at.x - 1.2, y: at.y + 1 })
        await pause(b, 1000)
      }
    })()
    await Promise.all([lead, follow, glide(a, { tilt: 34, distance: 12, yaw: 30 }, { tilt: 44, distance: 17, yaw: -20 }, 4500)])
    await pause(a, 1500)
  })

  // The Greenhaven Guardian, together: Hana chooses, Ravi joins, Hana starts; both answer until it falls.
  const victory = a.getByText(T('boss.victory'))
  await shot(a, 'tt-v36-boss', async () => {
    await openBoss(a)
    await pause(a, 1800)
    await a.getByRole('button', { name: T('coop.together') }).click()
    const join = b.getByRole('alertdialog', { name: T('coop.joinPrompt', { name: HERO, boss: T('boss.name') }) })
    await expect(join).toBeVisible({ timeout: 20_000 })
    await join.getByRole('button', { name: T('coop.join') }).click()
    await expect(a.getByRole('button', { name: T('coop.start') })).toBeEnabled({ timeout: 20_000 })
    await pause(a, 1500)
    await a.getByRole('button', { name: T('coop.start') }).click()
    for (let i = 0; i < 40 && !(await victory.isVisible()); i++) {
      for (const p of [b, a]) {
        if (await victory.isVisible()) break
        const cont = fight(p).getByRole('button', { name: T('battle.continue') })
        if (await cont.isVisible().catch(() => false)) {
          await pause(p, p === a ? 1400 : 200)
          await cont.click({ timeout: 3000 }).catch(() => undefined)
          continue
        }
        if (await fight(p).locator('p.text-xl').isVisible().catch(() => false)) {
          await pause(p, p === a ? 1500 : 300) // Hana's screen is the one on camera: time to read
          await answerRight(p).catch(() => undefined)
          await pause(p, p === a ? 1500 : 300)
        }
      }
      await pause(a, 300)
    }
    await expect(victory).toBeVisible({ timeout: 30_000 })
    await pause(a, 4500)
  })
  await b.context().close()

  // ── Off camera: more materials (each node grows back after 3 minutes) ──
  await world(a, 'greenhaven')
  await gather(a, 'harvest_tree', 47)
  await gather(a, 'harvest_rock', 31)
  await gather(a, 'herb', 16)

  // ── Her journal, missions, Home and the feedback form (filled in, never sent) ──
  await a.goto('/journal')
  await a.getByRole('tab', { name: T('journal.achievements') }).click()
  await pause(a, 2000)
  await shot(a, 'tt-v32-journal', async () => {
    await pause(a, 2500)
    for (let i = 0; i < 5; i++) {
      await a.mouse.wheel(0, 120)
      await pause(a, 350)
    }
    await pause(a, 1500)
  })
  await a.getByRole('tab', { name: T('journal.missions'), exact: true }).click()
  await pause(a, 2000)
  await shot(a, 'tt-v32-missions', async () => {
    await pause(a, 2500)
    const claim = a.getByRole('button', { name: new RegExp(T('missions.claim')) }).first()
    if (await claim.isEnabled().catch(() => false)) {
      await claim.click()
      await pause(a, 3000)
    }
    await pause(a, 1500)
  })
  await a.goto('/home')
  await pause(a, 3000)
  await shot(a, 'tt-v39-home', () => pause(a, 4000))
  await shot(a, 'tt-v39-feedback', async () => {
    await pause(a, 800)
    const more = a.getByRole('button', { name: T('home.more') })
    if (await more.isVisible()) {
      await more.click()
      await pause(a, 1200)
    }
    await a.getByRole('button', { name: T('feedback.title') }).first().click()
    const form = a.getByRole('dialog', { name: T('feedback.title') })
    await expect(form).toBeVisible()
    await pause(a, 1500)
    await form.getByRole('group', { name: T('feedback.what') }).getByRole('button', { name: T('feedback.idea') }).click()
    await pause(a, 1000)
    await form.getByRole('button', { name: T('feedback.star', { n: 5 }) }).click()
    await pause(a, 1000)
    await form.getByLabel(T('feedback.pick')).selectOption({ label: T('feedback.presets.f12') })
    await pause(a, 2500)
    await expect(form.getByRole('button', { name: T('feedback.send') })).toBeEnabled() // ready to send; never pressed
  })
  await a.keyboard.press('Escape')

  // ── Her island, part two: collect, upgrade (same view before and after), the garden, the Malaysian pieces ──
  await a.goto('/home')
  await enterWorldMs(a)
  await tips(a)
  await sailTo(a, 'my_island')
  await tips(a)
  await setCamera(a, CLASSIC)
  await walkTo(a, LUMBER, 'building', 'lumber_camp')
  const due = built + 20 * 60_000
  if (Date.now() < due) await pause(a, due - Date.now())
  await setCamera(a, CAMP)
  await pause(a, 2500)
  await shot(a, 'tt-v34-collect', async () => {
    await pause(a, 600)
    await a.keyboard.press('e')
    await expect(lumber).toBeVisible()
    await pause(a, 2200)
    await lumber.getByRole('button', { name: new RegExp(T('production.collect', { n: '\\d+' })) }).click()
    await pause(a, 3200)
    await closeDialog(a, T('production.name.lumber_camp'), T('common.close'))
    await pause(a, 1200)
  })
  await shot(a, 'tt-v34-before', () => pause(a, 3500))
  await shot(a, 'tt-v34-upgrade', async () => {
    await pause(a, 600)
    await a.keyboard.press('e')
    await expect(lumber).toBeVisible()
    await pause(a, 2200)
    await lumber.getByRole('button', { name: new RegExp(T('production.upgrade')) }).click()
    await pause(a, 3000)
    await closeDialog(a, T('production.name.lumber_camp'), T('common.close'))
    await pause(a, 1000)
  })
  await shot(a, 'tt-v34-after', () => pause(a, 3500))
  await shot(a, 'tt-v34-camp-orbit', () => glide(a, CAMP, { tilt: 34, distance: 10, yaw: 75 }, 6000))
  await setCamera(a, CLASSIC)
  await goNear(a, HOME)
  await build(a, 'tt-v34-build-2', STAGE2)
  await still(a, 'tt-v34-s2')
  await build(a, 'tt-v34-build-3', STAGE3)
  await still(a, 'tt-v34-s3')
  await shot(a, 'tt-v34-final', () => glide(a, BUILD, { tilt: 62, distance: 36, yaw: 330 }, 9000))
  await setCamera(a, { tilt: 62, distance: 28, yaw: 330 })
  await pause(a, 1500)
  await shot(a, 'tt-v31-island', () => glide(a, { tilt: 62, distance: 28, yaw: 330 }, { tilt: 38, distance: 14, yaw: 40 }, 8000))
  console.log(`level at the end: ${await level(a)}`)
  await sailTo(a, 'greenhaven')

  // ── The same hero on a computer (keyboard), then on a phone held sideways (the joystick; a circle shows the finger) ──
  const pc = await sameHero(browser, a, { viewport: { width: 1280, height: 720 } })
  await a.context().close()
  await world(pc, 'greenhaven')
  await tips(pc)
  await setCamera(pc, { tilt: 46, distance: 20, yaw: 0 })
  await pause(pc, 1500)
  await shot(pc, 'tt-v40-desktop', () => walk(pc, [['ArrowUp', 1800], ['ArrowRight', 1600], ['ArrowUp', 1400], ['ArrowLeft', 1200]]))
  const phone = await sameHero(browser, pc, { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  await pc.context().close()
  await phone.addInitScript(SHOW_TOUCHES)
  await phone.goto('/home')
  await phone.evaluate(() => localStorage.removeItem('eduventure.camera')) // a phone's own closer camera
  await phone.goto('/world?weather=leaves')
  await ready(phone)
  await pause(phone, 2500)
  await tips(phone)
  await shot(phone, 'tt-v40-phone', async () => {
    await pause(phone, 600)
    const push = async (dx: number, dy: number, ms: number) => {
      for (let k = 1; k <= 6; k++) await phone.mouse.move(150 + (dx * k) / 6, 290 + (dy * k) / 6)
      await pause(phone, ms)
    }
    await phone.mouse.move(150, 290)
    await phone.mouse.down()
    await push(0, -55, 1600)
    await push(55, -20, 1400)
    await push(-50, -30, 1400)
    await phone.mouse.up()
    await pause(phone, 800)
  })
})
