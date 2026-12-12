import { expect, test, type Browser, type Page } from '@playwright/test'
import { glide, setCamera, walk, walkTo } from './camera'
import { approve, releaseChildren, signInAdmin } from './guardian'
import { BUILD, CHESTS, closeDialog, gather, HOME, near, NEAR, panel, place } from './island'
import { enterWorldMs, newPlayerMs, state, T } from './ms'
import { battle, CLASSIC, elder, PLAY, rpc, sailTo, tap, world } from './play'
import { shot } from './recorder'
import { SHOW_TOUCHES } from './touch'

// TikTok videos 21–30 (fourth brief, Dec 2026): one hero, Sofea, from her first minutes to an ordinary day, so every
// video can follow the same character (the brief: "do not change character appearances between shots"; she never
// changes clothes or wears a reward). Local dev server with the live Supabase project and room server, Malay interface.
// Sofea and her friend Danial are 15-year-old test accounts (navigator.webdriver) approved by the owner's admin
// account as their parent, so they can be friends; the link is removed after (guardian.ts).
// - Her first minutes (video 29): loading, welcome, sign-up, the creator, Home, the first tips, a walk, and Tok Rowan's
//   first quest with its battle and report (the first level-up).
// - Off camera, what a few sessions would earn (as tt-v6-island): the chests, materials from real nodes, three
//   battles, a Pondok and a garden on My island, and the lumber camp.
// - An ordinary day (video 24): the game opens to Home, a walk, two battles, the boat to My island, the lumber camp's
//   wood collected, then Danial meets her in Greenhaven and they wave.
// - The hero standing in the world as the camera pulls away (videos 21, 30), and the same hero on a computer and on a
//   phone held sideways (video 27).

const HERO = 'Sofea'
const FRIEND = 'Danial'
const LUMBER = { x: 4.5, y: 3.5 } // the lumber camp's plot on My island
const pause = (p: Page, ms: number) => p.waitForTimeout(ms)
const next = (p: Page) => p.getByRole('button', { name: T('common.next'), exact: true }).click()
const tips = async (p: Page) => {
  for (let i = 0; i < 4; i++) await p.getByRole('button', { name: T('tutorial.gotIt'), exact: true }).click({ timeout: 2500 }).catch(() => undefined)
}
const emote = async (p: Page, e: string) => {
  await p.getByRole('button', { name: T('multiplayer.emotes') }).click({ timeout: 5000 })
  await p.getByRole('button', { name: T(`multiplayer.emote.${e}`) }).click({ timeout: 5000 })
}
/** A second window with the hero's saved session (one window at a time: the room server sees one player). */
const sameHero = async (browser: Browser, from: Page, options: object) =>
  (await browser.newContext({ storageState: await from.context().storageState(), locale: 'ms-MY', ...options })).newPage()

test.beforeAll(signInAdmin)
test.afterAll(releaseChildren)

test('tt v21: one hero, her first minutes and an ordinary day', async ({ browser }) => {
  test.setTimeout(4_800_000)
  const a = await (await browser.newContext({ viewport: null, locale: 'ms-MY' })).newPage()
  const year = String(new Date().getFullYear() - 15)

  // ── Her first minutes ──
  await a.goto('/welcome')
  await a.evaluate(() => localStorage.setItem('eduventure.camera', JSON.stringify({ tilt: 40, distance: 15, fov: 30, yaw: 0 })))
  const startBtn = a.getByRole('button', { name: new RegExp(T('welcome.start')) })
  await shot(a, 'tt-v29-start', async () => {
    await a.goto('/')
    const tapIt = a.getByRole('button', { name: new RegExp(T('loading.tapToStart')) })
    if (await tapIt.waitFor({ timeout: 40_000 }).then(() => true, () => false)) {
      await pause(a, 1500)
      await tapIt.click()
    }
    await expect(startBtn).toBeVisible({ timeout: 60_000 })
    await pause(a, 2500)
    await startBtn.click()
    await expect(a.getByLabel(T('auth.birthYear'))).toBeVisible({ timeout: 30_000 })
    await pause(a, 1500)
  })
  if (!(await a.getByLabel(T('auth.birthYear')).isVisible().catch(() => false))) {
    await a.goto('/welcome')
    await startBtn.click()
  }
  await shot(a, 'tt-v29-signup', async () => {
    await pause(a, 900)
    await a.getByLabel(T('auth.birthYear')).selectOption(year)
    await pause(a, 1200)
    await next(a)
    await pause(a, 1200)
    await a.getByRole('button', { name: new RegExp(T('levels.lower_secondary.name').replace(/[/()]/g, '.')) }).click()
    await pause(a, 1000)
    await next(a)
    await pause(a, 900)
    await a.getByPlaceholder(T('onboarding.searchCountry')).pressSequentially('Malaysia', { delay: 90 })
    await pause(a, 600)
    await a.getByRole('listbox', { name: T('onboarding.steps.country') }).getByRole('option', { name: /Malaysia/ }).click()
    await pause(a, 900)
    await next(a)
    await pause(a, 900)
    await a.getByRole('button', { name: /International|Antarabangsa/ }).click()
    await pause(a, 800)
    await next(a)
    await pause(a, 800)
    await a.getByRole('button', { name: T('onboarding.gradeSkip') }).click()
    await pause(a, 700)
    await next(a)
    await pause(a, 900)
    await next(a)
    await pause(a, 900)
    await a.getByRole('button', { name: /^(Science|Sains)$/ }).click()
    await pause(a, 500)
    await a.getByRole('button', { name: /^(Mathematics|Matematik)$/ }).click()
    await pause(a, 900)
    await next(a)
    await pause(a, 900)
    await next(a)
    await pause(a, 900)
    await a.getByRole('button', { name: T('onboarding.finish') }).click()
    await expect(a.getByRole('button', { name: T('character.save') })).toBeVisible({ timeout: 30_000 })
    await pause(a, 1500)
  })
  await shot(a, 'tt-v29-creator', async () => {
    await pause(a, 800)
    for (let i = 0; i < 4; i++) {
      await a.getByRole('button', { name: T('character.randomise') }).click()
      await pause(a, 1100)
    }
    await a.getByRole('button', { name: T('character.turn') }).click()
    await pause(a, 2200)
    await a.getByRole('tab', { name: T('character.tabs.name') }).click()
    await pause(a, 800)
    await a.getByLabel(T('character.nameLabel')).fill('')
    await a.getByLabel(T('character.nameLabel')).pressSequentially(HERO, { delay: 140 })
    await pause(a, 1000)
    await a.getByRole('button', { name: T('character.save') }).click()
    await expect(a).toHaveURL(/\/home$/, { timeout: 60_000 })
    await pause(a, 3000)
  })
  await expect(a).toHaveURL(/\/home$/, { timeout: 60_000 })
  // Home → the world: the first tips, then a few steps with the keys the tip names.
  await shot(a, 'tt-v29-world', async () => {
    await pause(a, 800)
    await enterWorldMs(a)
    await pause(a, 3000)
    for (let i = 0; i < 4; i++) {
      const ok = a.getByRole('button', { name: T('tutorial.gotIt'), exact: true })
      if (!(await ok.isVisible().catch(() => false))) break
      await pause(a, 1800)
      await ok.click()
    }
    await pause(a, 800)
    await walk(a, [['w', 1300], ['d', 1100], ['s', 700]])
    await pause(a, 800)
  })
  await tips(a)
  await world(a, 'greenhaven')
  await shot(a, 'tt-v29-walk', () => Promise.all([glide(a, PLAY, { tilt: 44, distance: 18, yaw: 35 }, 6500), walk(a, [['ArrowUp', 2200], ['ArrowLeft', 1800], ['ArrowUp', 1500]])]))

  // Tok Rowan's first quest: talk, calm a monster, report back (30 XP, 20 gold, the first level-up). The Leaf Crown
  // stays in the bag, so she looks the same in every shot.
  await elder(a, 'tt-v29-quest')
  await battle(a, 'tt-v29-battle', { levelUpAs: 'tt-v29-levelup' })
  await setCamera(a, CLASSIC)
  await elder(a, 'tt-v29-report')
  const reward = a.getByRole('dialog', { name: T('story.complete') })
  await expect(reward).toBeVisible({ timeout: 15_000 })
  await shot(a, 'tt-v29-reward', async () => {
    await pause(a, 3500)
    await reward.getByRole('button', { name: T('story.onward') }).click()
    await pause(a, 800)
  })

  // ── Off camera: her friend, and what a few sessions would earn ──
  await approve(a)
  const b = await (await browser.newContext({ viewport: null, locale: 'ms-MY' })).newPage()
  await newPlayerMs(b, FRIEND, { looks: 5, year })
  await approve(b)
  await a.goto('/friends')
  const codeA = (await a.getByRole('region', { name: T('friends.yourCode') }).locator('span.font-mono').innerText()).trim()
  await b.goto('/friends')
  await b.getByLabel(T('friends.codeLabel'), { exact: true }).fill(codeA)
  await b.getByRole('button', { name: T('friends.addButton'), exact: true }).click()
  await a.reload()
  await a.getByRole('button', { name: T('friends.acceptName', { name: FRIEND }) }).click({ timeout: 30_000 })
  await expect(a.getByText(T('friends.nowFriends'))).toBeVisible()
  await b.goto('/home')

  await world(a, 'greenhaven')
  for (const [p_place, p_x, p_y] of CHESTS) await rpc(a, 'open_chest', { p_place, p_x, p_y })
  await gather(a, 'harvest_tree', 30)
  await gather(a, 'harvest_rock', 24)
  await gather(a, 'herb', 16)
  for (let i = 1; i <= 3; i++) await battle(a, `tt-v21-quiet-${i}`, { quiet: true })

  // My island: a Pondok, a path and a garden (as tt-v6-house and -garden, unfilmed), then the lumber camp.
  await sailTo(a, 'my_island')
  await tips(a)
  await setCamera(a, CLASSIC)
  for (let i = 0; i < 6 && !(await near(a, HOME)); i++) {
    await tap(a, { x: HOME.x + 0.5, y: HOME.y + 0.5 })
    await pause(a, 2500)
  }
  await a.getByRole('button', { name: T('island.build'), exact: true }).click()
  await expect(panel(a)).toBeVisible()
  await setCamera(a, BUILD)
  await pause(a, 2000)
  for (const [tab, item, x, y] of [
    ['house', 'house_pondok', 13, 22], ['paths', 'path_stones', 14, 24], ['paths', 'path_stones', 14, 25],
    ['garden', 'bunga_raya', 12, 24], ['garden', 'bush_round', 15, 22], ['garden', 'sunflower', 12, 25],
    ['trees', 'tree_coconut', 11, 23], ['trees', 'tree_banana', 16, 22], ['lights', 'pelita', 13, 24],
    ['lights', 'pelita', 15, 24], ['malaysian', 'wau_stand', 16, 24], ['malaysian', 'congkak_table', 13, 26],
  ] as const) await place(a, tab, item, x, y)
  await panel(a).getByRole('button', { name: T('island.done') }).click()
  await pause(a, 1500)
  await setCamera(a, CLASSIC)
  await walkTo(a, LUMBER, 'building', 'lumber_camp')
  await a.keyboard.press('e')
  const lumber = a.getByRole('dialog', { name: T('production.name.lumber_camp') })
  await expect(lumber).toBeVisible()
  await lumber.getByRole('button', { name: new RegExp(T('production.build', { gold: '\\d+' })) }).click()
  await expect(lumber.getByRole('button', { name: new RegExp(T('production.upgrade')) })).toBeVisible()
  const built = Date.now() // it makes 6 wood an hour: about 20 minutes on, 2 are ready to collect
  await closeDialog(a, T('production.name.lumber_camp'), T('common.close'))
  await sailTo(a, 'greenhaven')

  // ── An ordinary day ──
  await shot(a, 'tt-v24-open', async () => {
    await a.goto('/')
    const tapIt = a.getByRole('button', { name: new RegExp(T('loading.tapToStart')) })
    if (await tapIt.waitFor({ timeout: 40_000 }).then(() => true, () => false)) {
      await pause(a, 1200)
      await tapIt.click()
    }
    await expect(a).toHaveURL(/\/home$/, { timeout: 60_000 })
    await pause(a, 2500)
    await enterWorldMs(a)
    await pause(a, 3000)
  })
  await tips(a)
  await world(a, 'greenhaven')
  await shot(a, 'tt-v24-walk', () => Promise.all([glide(a, PLAY, { tilt: 46, distance: 19, yaw: -40 }, 6500), walk(a, [['ArrowDown', 1600], ['ArrowRight', 1900], ['ArrowDown', 1400]])]))
  await battle(a, 'tt-v24-battle-1', { levelUpAs: 'tt-v24-levelup' })
  await battle(a, 'tt-v24-battle-2', { missFirst: true, levelUpAs: 'tt-v24-levelup' })

  await sailTo(a, 'my_island', 'tt-v24-sail')
  await tips(a)
  await setCamera(a, CLASSIC)
  for (let i = 0; i < 6 && !(await near(a, HOME)); i++) {
    await tap(a, { x: HOME.x + 0.5, y: HOME.y + 0.5 })
    await pause(a, 2500)
  }
  await setCamera(a, { tilt: 62, distance: 28, yaw: 330 })
  await pause(a, 1500)
  await shot(a, 'tt-v24-island', () => glide(a, { tilt: 62, distance: 28, yaw: 330 }, { tilt: 38, distance: 14, yaw: 40 }, 8000))
  await setCamera(a, CLASSIC)
  await walkTo(a, LUMBER, 'building', 'lumber_camp')
  const ready = built + 20 * 60_000
  if (Date.now() < ready) await pause(a, ready - Date.now())
  await setCamera(a, NEAR)
  await pause(a, 1800)
  await shot(a, 'tt-v24-collect', async () => {
    await pause(a, 600)
    await a.keyboard.press('e')
    await expect(lumber).toBeVisible()
    await pause(a, 2200)
    await lumber.getByRole('button', { name: new RegExp(T('production.collect', { n: '\\d+' })) }).click()
    await pause(a, 3200)
  })
  await closeDialog(a, T('production.name.lumber_camp'), T('common.close'))
  await sailTo(a, 'greenhaven')

  // Danial comes to find her in Greenhaven; they wave.
  await setCamera(a, { tilt: 40, distance: 14, yaw: 0 })
  await enterWorldMs(b)
  await setCamera(b, CLASSIC)
  // He may start anywhere in Greenhaven: off camera he walks until he's a short way off (each tap goes toward her).
  const gap = async () => {
    const [p, q] = [(await state(a)).player, (await state(b)).player]
    return Math.hypot(p.x - q.x, p.y - q.y)
  }
  for (let i = 0; i < 20 && (await gap()) > 7; i++) {
    const at = (await state(a)).player
    await tap(b, { x: at.x + 4, y: at.y + 4 })
    await pause(b, 2500)
  }
  await expect(a.getByRole('button', { name: T('multiplayer.openCard', { name: FRIEND }) })).toBeVisible({ timeout: 60_000 })
  const meet = async () => {
    const at = (await state(a)).player
    await tap(b, { x: at.x + 1.6, y: at.y + 1.2 })
  }
  await pause(a, 2500)
  await shot(a, 'tt-v24-meet', async () => {
    await pause(a, 800)
    const turn = glide(a, { tilt: 40, distance: 14, yaw: 0 }, { tilt: 34, distance: 12, yaw: 30 }, 7000)
    await meet()
    await pause(a, 3200)
    await emote(b, 'wave')
    await pause(a, 900)
    await emote(a, 'wave')
    await pause(a, 1500)
    await emote(b, 'thumbs_up')
    await turn
    await pause(a, 1000)
  })
  await b.context().close()

  // The hero alone, facing the camera, then the camera pulls away over the village.
  await world(a, 'greenhaven')
  await a.keyboard.down('ArrowDown')
  await pause(a, 450)
  await a.keyboard.up('ArrowDown')
  await setCamera(a, { tilt: 22, distance: 7, yaw: 20 })
  await pause(a, 2000)
  await shot(a, 'tt-v21-reveal', () => glide(a, { tilt: 22, distance: 7, yaw: 20 }, { tilt: 58, distance: 34, yaw: -30 }, 9000))
  await setCamera(a, PLAY)
  await pause(a, 1500)
  await shot(a, 'tt-v30-hero', () => glide(a, { tilt: 40, distance: 15, yaw: 0 }, { tilt: 24, distance: 8, yaw: 45 }, 6000))

  // The same hero on a computer (keyboard), then on a phone held sideways (the joystick; a circle shows the finger).
  const pc = await sameHero(browser, a, { viewport: { width: 1280, height: 720 } })
  await a.context().close()
  await world(pc, 'greenhaven')
  await tips(pc)
  await setCamera(pc, { tilt: 46, distance: 20, yaw: 0 })
  await pause(pc, 1500)
  await shot(pc, 'tt-v27-desktop', () => walk(pc, [['ArrowUp', 1800], ['ArrowRight', 1600], ['ArrowUp', 1400], ['ArrowLeft', 1200]]))
  const phone = await sameHero(browser, pc, { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  await pc.context().close()
  await phone.addInitScript(SHOW_TOUCHES)
  await phone.goto('/home')
  await phone.evaluate(() => localStorage.removeItem('eduventure.camera')) // a phone's own closer camera
  await phone.goto('/world?weather=leaves')
  await phone.waitForFunction(() => ((window as unknown as { __game?: { getState: () => { player: { x: number } } } }).__game?.getState().player.x ?? 0) > 0, null, { timeout: 60_000 })
  await pause(phone, 2500)
  await tips(phone)
  await shot(phone, 'tt-v27-phone', async () => {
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
