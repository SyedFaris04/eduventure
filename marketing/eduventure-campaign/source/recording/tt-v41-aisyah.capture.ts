import { writeFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { COPY } from '../../../../site/copy'
import { glide, setCamera, walk, type Cam } from './camera'
import { BUILD, CHESTS, gather, HOME, panel, place } from './island'
import { answerRight, seen, state, T } from './ms'
import { battle, CLASSIC, elder, PLAY, rpc, sailTo, tap, world } from './play'
import { RECORDINGS, shot, started } from './recorder'
import { SHOW_CURSOR } from './touch'

// TikTok videos 41–50 (sixth brief, Dec 2026): one new hero, Aisyah (15, lower secondary; blue tudung, explorer vest,
// a quill and a book bag), in every new gameplay shot. Local dev server with the live Supabase project, Malay interface.
// - The live website with a visible pointer: "Main percuma", the live game's loading screen, the welcome page.
// - The game's own "Teroka Dunia" page (5 regions open now, 7 planned) for video 48.
// - Her sign-up and the character creator, tab by tab (video 46); entering the world for the first time (video 43).
// - Walking Greenhaven, Tok Rowan's first quest, her first battles and level-up (video 44), aerials and close-ups.
// - The Greenhaven Guardian alone: its rounds are Matematik, Sains, Hikmah (words and knowledge) and Akhir (video 42).
// - Sailing to the four subject islands, a battle on each (their monsters ask that island's subjects).
// - Her island: a pondok and a path, from gold and materials gathered off camera (chests and nodes, as tt-v31-hana).
// Every question answered is logged with its time inside the clip (tt-v41-questions.json) for honest labels.

const SITE = 'https://syedfaris04.github.io/eduventure/'
const HERO = 'Aisyah'
const pause = (p: Page, ms: number) => p.waitForTimeout(ms)
const tips = async (p: Page) => {
  for (let i = 0; i < 4; i++) await p.getByRole('button', { name: T('tutorial.gotIt'), exact: true }).click({ timeout: 2500 }).catch(() => undefined)
}
const ready = (p: Page) => p.waitForFunction(() => ((window as unknown as { __game?: { getState: () => { player: { x: number } } } }).__game?.getState().player.x ?? 0) > 0, null, { timeout: 60_000 })
async function sky(p: Page, weather: string) {
  await p.goto(`/world?weather=${weather}`)
  await ready(p)
  await tips(p)
  await pause(p, 4000)
}
async function smoothScroll(page: Page, px: number, ms: number) {
  await page.evaluate(
    ([dy, dur]) =>
      new Promise<void>((done) => {
        const y0 = scrollY
        const t0 = performance.now()
        const step = () => {
          const k = Math.min(1, (performance.now() - t0) / dur)
          scrollTo(0, y0 + dy * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2))
          if (k < 1) requestAnimationFrame(step)
          else done()
        }
        requestAnimationFrame(step)
      }),
    [px, ms] as const,
  )
}
/** Moves the pointer to the middle of an element in small steps, then clicks it. */
async function point(p: Page, el: ReturnType<Page['locator']>) {
  await el.scrollIntoViewIfNeeded()
  const box = (await el.boundingBox())!
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 28 })
  await pause(p, 450)
  await el.click()
}
const openBoss = (p: Page) => p.evaluate(() => (window as unknown as { __game: { setState: (s: object) => void } }).__game.setState({ boss: 'guardian' }))
const fight = (p: Page) => p.locator('section[role=dialog]')
/** Faces the camera (a short step towards it), so close-ups show her face. */
async function faceCamera(p: Page) {
  await p.keyboard.down('ArrowDown')
  await pause(p, 420)
  await p.keyboard.up('ArrowDown')
  await pause(p, 600)
}
/** Arrive on an island: a slow aerial of it, then a battle with one of its own monsters. */
async function island(p: Page, place: string, name: string, sail?: string) {
  await sailTo(p, place, sail)
  await tips(p)
  const from: Cam = { tilt: 56, distance: 30, yaw: -30 }
  await setCamera(p, from)
  await pause(p, 2500)
  await shot(p, `tt-v42-${name}`, () => glide(p, from, { tilt: 34, distance: 14, yaw: 25 }, 8000))
  await setCamera(p, PLAY)
  await battle(p, `tt-v42-battle-${name}`, { levelUpAs: 'tt-v42-levelup' })
}

test('tt v41: Aisyah, from the website to her island: the creator, first steps, the Guardian, four islands', async ({ browser }) => {
  test.setTimeout(3_600_000)
  const a = await (await browser.newContext({ viewport: null, locale: 'ms-MY' })).newPage()
  await a.addInitScript(SHOW_CURSOR)

  // ── The live website: the pointer goes to "Main percuma"; the live game loads; tap to start; the welcome page ──
  await a.goto(SITE)
  await pause(a, 6000) // the 3D hero loads
  await shot(a, 'tt-v43-site', async () => {
    await a.mouse.move(130, 260)
    await a.mouse.move(300, 420, { steps: 30 })
    await pause(a, 1200)
    await point(a, a.getByRole('link', { name: COPY.ms.hero.play }).first())
    await expect(a).toHaveURL(/\/eduventure\/play\//)
    const tapToStart = a.getByRole('button', { name: new RegExp(T('loading.tapToStart')) })
    await expect(tapToStart).toBeVisible({ timeout: 60_000 })
    await pause(a, 1500)
    await point(a, tapToStart)
    await expect(a.getByRole('button', { name: new RegExp(T('welcome.start')) })).toBeVisible({ timeout: 60_000 })
    await pause(a, 3500)
  })

  // ── The game's own region page (local build, same code): 5 open now, 7 planned ──
  await a.goto('/welcome')
  await expect(a.getByRole('link', { name: new RegExp(T('welcome.explore')) })).toBeVisible({ timeout: 60_000 })
  await pause(a, 3000)
  await shot(a, 'tt-v48-explore', async () => {
    await point(a, a.getByRole('link', { name: new RegExp(T('welcome.explore')) }))
    await expect(a.getByRole('heading', { name: T('explore.title') })).toBeVisible({ timeout: 30_000 })
    await pause(a, 2500)
    await smoothScroll(a, 2600, 14000)
    await pause(a, 2000)
  })

  // ── Sign-up: age, level, country, curriculum, subjects (filmed straight through) ──
  const next = () => a.getByRole('button', { name: T('common.next'), exact: true }).click()
  await a.goto('/welcome')
  await a.evaluate(() => localStorage.setItem('eduventure.camera', JSON.stringify({ tilt: 40, distance: 15, fov: 30, yaw: 0 })))
  await a.reload()
  await expect(a.getByRole('button', { name: new RegExp(T('welcome.start')) })).toBeVisible({ timeout: 60_000 })
  await pause(a, 2000)
  await shot(a, 'tt-v43-onboard', async () => {
    await point(a, a.getByRole('button', { name: new RegExp(T('welcome.start')) }))
    await a.getByLabel(T('auth.birthYear')).selectOption(String(new Date().getFullYear() - 15))
    await pause(a, 1200)
    await next()
    await pause(a, 1500)
    await point(a, a.getByRole('button', { name: new RegExp(T('levels.lower_secondary.name').replace(/[/()]/g, '.')) }))
    await pause(a, 1000)
    await next()
    await a.getByPlaceholder(T('onboarding.searchCountry')).fill('Malaysia')
    await a.getByRole('listbox', { name: T('onboarding.steps.country') }).getByRole('option', { name: /Malaysia/ }).click()
    await pause(a, 900)
    await next()
    await a.getByRole('button', { name: /International|Antarabangsa/ }).click()
    await pause(a, 900)
    await next()
    await a.getByRole('button', { name: T('onboarding.gradeSkip') }).click()
    await next()
    await pause(a, 900)
    await next()
    for (const s of [/^(Mathematics|Matematik)$/, /^(Science|Sains)$/, /^(English|Bahasa Inggeris)$/]) {
      await a.getByRole('button', { name: s }).click({ timeout: 5000 }).catch(() => console.warn(`no subject button ${s}`))
      await pause(a, 500)
    }
    await pause(a, 1000)
    await next()
    await next()
    await pause(a, 900)
    await a.getByRole('button', { name: T('onboarding.finish') }).click()
    await expect(a.getByRole('button', { name: T('character.save') })).toBeVisible({ timeout: 30_000 })
    await pause(a, 2000)
  })

  // ── The character creator, tab by tab: trying options, then her look; turn around; her name; save ──
  const tab = (id: string) => a.getByRole('tab', { name: T(`character.tabs.${id}`) })
  const opt = (value: string) => a.getByRole('button', { name: T(`character.opt.${value}`), exact: true }).first()
  const colour = (n: number) => a.getByRole('button', { name: T('character.colour', { n }), exact: true }).first()
  const pick = async (el: ReturnType<Page['locator']>, ms = 900) => {
    await point(a, el)
    await pause(a, ms)
  }
  // At 540 px the creator is one column and the options push the preview off-screen; zoomed out it is the
  // two-column layout with the preview held in view. Undone once the character is saved.
  const zoom = (on: boolean) =>
    a.evaluate((on) => {
      document.getElementById('root')!.style.zoom = on ? '0.7' : ''
      document.getElementById('tt-zoom')?.remove()
      if (on) document.head.insertAdjacentHTML('beforeend', '<style id="tt-zoom">#root main{min-height:calc(100dvh / 0.7)!important}</style>')
    }, on)
  await zoom(true)
  await pause(a, 600)
  await shot(a, 'tt-v46-creator', async () => {
    await pause(a, 1500)
    await pick(tab('body'))
    await pick(colour(4))
    await pick(tab('hair'))
    for (const h of ['long', 'ponytail', 'curly', 'hijab']) await pick(opt(h), 1000)
    await pick(colour(10), 1300)
    await pick(tab('face'))
    await pick(opt('sparkle'))
    await pick(opt('smile'))
    await pick(tab('outfit'))
    for (const o of ['robe_purple', 'hoodie_orange', 'vest_blue']) await pick(opt(o), 1000)
    await pick(opt('trousers_dark'))
    await pick(opt('sneakers_red'))
    await pick(tab('gear'))
    await pick(opt('quill'))
    await pick(opt('book_bag'), 1300)
    const turn = a.getByRole('button', { name: new RegExp(T('character.turn')) })
    await pick(turn, 1600)
    await pick(turn, 1300)
    await pick(tab('name'))
    await a.getByLabel(T('character.nameLabel')).fill('')
    await a.getByLabel(T('character.nameLabel')).pressSequentially(HERO, { delay: 140 })
    await pause(a, 1500)
    await point(a, a.getByRole('button', { name: T('character.save') }))
    await expect(a).toHaveURL(/\/home$/, { timeout: 60_000 })
    await zoom(false)
    await pause(a, 3000)
  })
  await zoom(false) // also when the shot failed part-way

  // ── Into the world for the first time ──
  await shot(a, 'tt-v43-enter', async () => {
    await pause(a, 800)
    await point(a, a.getByRole('link', { name: new RegExp(T('home.enterWorld')) }))
    await expect(a).toHaveURL(/\/world$/, { timeout: 60_000 })
    await ready(a)
    await pause(a, 5000)
  })
  await tips(a)
  await world(a, 'greenhaven')
  await tips(a)
  await faceCamera(a)
  const LOOK_A: Cam = { tilt: 16, distance: 6, yaw: 15 }
  await setCamera(a, LOOK_A)
  await pause(a, 2000)
  await shot(a, 'tt-v43-look', () => glide(a, LOOK_A, { tilt: 48, distance: 24, yaw: -40 }, 9000))
  await setCamera(a, PLAY)
  await pause(a, 1500)
  await shot(a, 'tt-v43-walk', () =>
    Promise.all([glide(a, PLAY, { tilt: 36, distance: 13, yaw: 30 }, 8000), walk(a, [['ArrowUp', 2400], ['ArrowRight', 1800], ['ArrowUp', 1800], ['ArrowLeft', 1500]])]),
  )
  await setCamera(a, PLAY)
  await elder(a, 'tt-v43-npc')

  // ── Her first battles (the level-up is copied to tt-v44-levelup) ──
  for (let i = 1; i <= 3; i++) await battle(a, `tt-v44-battle-${i}`, { levelUpAs: 'tt-v44-levelup' })

  // ── Greenhaven from the air, close-ups, pull-aways (clear weather, the game's own switch) ──
  await sky(a, 'clear')
  const AIR_A: Cam = { tilt: 64, distance: 40, yaw: -50 }
  await setCamera(a, AIR_A)
  await pause(a, 2000)
  await shot(a, 'tt-v41-aerial', () => glide(a, AIR_A, { tilt: 44, distance: 22, yaw: 20 }, 10000))
  const AIR_B: Cam = { tilt: 30, distance: 30, yaw: 120 }
  await setCamera(a, AIR_B)
  await pause(a, 2000)
  await shot(a, 'tt-v41-fly', () => glide(a, AIR_B, { tilt: 50, distance: 26, yaw: 40 }, 9000))
  await setCamera(a, PLAY)
  await faceCamera(a)
  const ORBIT: Cam = { tilt: 12, distance: 4.6, yaw: 0 }
  await setCamera(a, ORBIT)
  await pause(a, 2500)
  await shot(a, 'tt-v46-orbit', () => glide(a, ORBIT, { tilt: 18, distance: 5.6, yaw: 220 }, 10000))
  await setCamera(a, PLAY)
  await faceCamera(a)
  const NEAR: Cam = { tilt: 20, distance: 6.5, yaw: 15 }
  await setCamera(a, NEAR)
  await pause(a, 2000)
  await shot(a, 'tt-v41-pull', () => glide(a, NEAR, { tilt: 60, distance: 38, yaw: -35 }, 10000))
  await setCamera(a, PLAY)
  await walk(a, [['ArrowUp', 900]])
  const LOW: Cam = { tilt: 12, distance: 5.5, yaw: 0 }
  await setCamera(a, LOW)
  await pause(a, 2000)
  await shot(a, 'tt-v50-horizon', () => glide(a, LOW, { tilt: 32, distance: 20, yaw: 12 }, 9000))

  // ── The Greenhaven Guardian, alone: Matematik, Sains, Hikmah, Akhir ──
  await world(a, 'greenhaven')
  await tips(a)
  const victory = a.getByText(T('boss.victory'))
  await shot(a, 'tt-v42-boss', async () => {
    await openBoss(a)
    await pause(a, 2500)
    const alone = a.getByRole('button', { name: T('coop.alone') })
    if (await alone.isVisible().catch(() => false)) await alone.click()
    for (let i = 0; i < 60 && !(await victory.isVisible()); i++) {
      const cont = fight(a).getByRole('button', { name: T('battle.continue') })
      if (await cont.isVisible().catch(() => false)) {
        await pause(a, 1700)
        await cont.click({ timeout: 3000 }).catch(() => undefined)
        continue
      }
      if (await fight(a).locator('p.text-xl').isVisible().catch(() => false)) {
        await pause(a, 2400) // time to read the question
        await answerRight(a).catch((e: Error) => console.warn(`boss answer: ${e.message.split('\n')[0]}`))
        await pause(a, 1800)
      }
      await pause(a, 300)
    }
    await expect(victory).toBeVisible({ timeout: 30_000 })
    await pause(a, 5000)
  })
  const back = a.getByRole('button', { name: T('battle.backToVillage') })
  if (await back.isVisible().catch(() => false)) await back.click()
  await pause(a, 1500)

  // ── Off camera: gold and materials for her island (the 15 chests, real nodes), as tt-v31-hana ──
  await world(a, 'greenhaven')
  for (const [p_place, p_x, p_y] of CHESTS) await rpc(a, 'open_chest', { p_place, p_x, p_y })
  await gather(a, 'harvest_tree', 30)
  await gather(a, 'harvest_rock', 20)

  // ── The four subject islands: an aerial and a battle on each ──
  await island(a, 'mathematics_mountains', 'maths', 'tt-v41-sail')
  await island(a, 'science_island', 'science')
  await island(a, 'language_kingdom', 'language')
  await island(a, 'technology_city', 'tech')

  // ── Her island: a pondok and a stone path, then the view ──
  await sailTo(a, 'my_island')
  await tips(a)
  await setCamera(a, CLASSIC)
  for (let i = 0; i < 8 && Math.hypot((await state(a)).player.x - HOME.x, (await state(a)).player.y - HOME.y) > 0.8; i++) {
    await tap(a, { x: HOME.x + 0.5, y: HOME.y + 0.5 })
    await pause(a, 2500)
  }
  await a.getByRole('button', { name: T('island.build'), exact: true }).click()
  await expect(panel(a)).toBeVisible()
  await setCamera(a, BUILD)
  await pause(a, 2000)
  await shot(a, 'tt-v46-build', async () => {
    for (const [t, item, x, y] of [['house', 'house_pondok', 13, 22], ['paths', 'path_stones', 14, 24], ['paths', 'path_stones', 14, 25], ['garden', 'bunga_raya', 12, 24]] as const)
      await place(a, t, item, x, y).catch((e: Error) => console.warn(`not placed ${item}: ${e.message.split('\n')[0]}`))
    await pause(a, 1500)
  })
  await panel(a).getByRole('button', { name: T('island.done') }).click()
  await pause(a, 1500)
  await shot(a, 'tt-v46-island', () => glide(a, BUILD, { tilt: 36, distance: 14, yaw: 35 }, 8000))

  // Each question answered, placed inside the clip that was recording then (seconds from its first frame).
  const shots = Object.entries(started).sort((p, q) => p[1] - q[1])
  const log = seen.map((s) => {
    const inShot = shots.filter(([, t]) => t <= s.at).at(-1)
    return { shot: inShot?.[0], t: inShot ? Math.round((s.at - inShot[1]) / 100) / 10 : null, id: s.id, subject: s.subject }
  })
  writeFileSync(`${RECORDINGS}tt-v41-questions.json`, JSON.stringify(log, null, 2))
  console.log(`questions: ${log.length}, level at the end: ${await a.getByRole('region', { name: T('world.hud') }).innerText().catch(() => '?')}`)
})
