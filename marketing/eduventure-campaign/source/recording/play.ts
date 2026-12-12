import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { setCamera, type Cam } from './camera'
import { answerRight, answerWrong, state, T, type GameState } from './ms'
import { RECORDINGS, shot } from './recorder'

// Shared playing helpers for the TikTok recordings (moved out of tt-solo.capture.ts unchanged): the island's own
// weather, walking to a monster off camera, a whole recorded battle, sailing, and the elder's story.

export const PLAY: Cam = { tilt: 40, distance: 15, yaw: 0 }
// Walking to a monster happens off camera, under the wider classic view (far tiles stay on screen, as in the e2e tests).
export const CLASSIC: Cam = { tilt: 52, distance: 22, yaw: 0 }
// Each island's weather comes from its own cycle (src/world3d/weather.ts); ?weather= picks a dry spell for filming.
export const WEATHER: Record<string, string> = { greenhaven: 'leaves', science_island: 'clear', mathematics_mountains: 'snow', language_kingdom: 'petals' }

/** Reloads the world (the island is kept on this device) with that island's chosen weather. */
export async function world(page: Page, place: string) {
  await page.goto(`/world?weather=${WEATHER[place]}`)
  await page.waitForFunction(() => ((window as unknown as { __game?: { getState: () => GameState } }).__game?.getState().player.x ?? 0) > 0, null, { timeout: 60_000 })
  await setCamera(page, PLAY)
  await page.waitForTimeout(2500)
}
const SUBJECTS = `${RECORDINGS}tt-subjects.json` // which subjects each battle clip asked (for honest on-screen labels)
// Earlier runs' entries stay: each recording session adds its own clips.
const subjects: Record<string, string[]> = existsSync(SUBJECTS) ? JSON.parse(readFileSync(SUBJECTS, 'utf8')) : {}

type W = { __world: { screenOf: (q: { x: number; y: number }) => { x: number; y: number } } }
/** Taps the map at a grid point, kept in the open middle of the portrait screen (clear of the hero card and map). */
export async function tap(page: Page, target: { x: number; y: number }) {
  const { pt, w, h } = await page.evaluate((p) => ({ pt: (window as unknown as W).__world.screenOf(p), w: innerWidth, h: innerHeight }), target)
  const boxes = await Promise.all([page.getByRole('region', { name: T('world.hud') }), page.getByRole('button', { name: T('world.minimapEnlarge') })].map((l) => l.boundingBox().catch(() => null)))
  // Only boxes in the top half push taps down (a wide screen keeps its map at the bottom right).
  const top = Math.max(160, ...boxes.map((b) => (b && b.y < h / 2 ? b.y + b.height + 24 : 0)))
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
  await page.mouse.click(clamp(pt.x, 70, w - 70), clamp(pt.y, top, h - 260))
}
export const promptIs = (page: Page, kind: string) => page.waitForFunction((k) => (window as unknown as { __game: { getState: () => GameState } }).__game.getState().prompt?.kind === k, kind, { timeout: 8_000 })
export const level = async (page: Page) => Number(new RegExp(T('world.levelShort', { level: '(\\d+)' })).exec(await page.getByRole('region', { name: T('world.hud') }).innerText())?.[1] ?? 1)

export async function toMonster(page: Page, kind?: string) {
  await setCamera(page, CLASSIC)
  for (let i = 0; i < 16 && (await state(page)).prompt?.kind !== 'monster'; i++) {
    const s = await state(page)
    const m = s.monsters.filter((x) => !kind || x.kind === kind).sort((a, b) => Math.hypot(a.x - s.player.x, a.y - s.player.y) - Math.hypot(b.x - s.player.x, b.y - s.player.y))[0]
    await tap(page, m)
    await promptIs(page, 'monster').catch(() => undefined)
  }
  await setCamera(page, PLAY)
  return (await state(page)).prompt?.kind === 'monster'
}

/** Walks (unrecorded) to the nearest monster, then records the whole battle at a pace a viewer can follow. */
export async function battle(page: Page, name: string, { kind, missFirst = false, levelUpAs = 'tt-levelup', quiet = false }: { kind?: string; missFirst?: boolean; levelUpAs?: string; quiet?: boolean } = {}) {
  // Monsters wander: if this one walked off while the camera eased back to the play view, go to it (or another) again.
  let near = false
  for (let k = 0; k < 3 && !near; k++) {
    if (!(await toMonster(page, kind)) && !(await toMonster(page))) continue
    await page.waitForTimeout(1500) // the camera eases back to the play view
    near = (await state(page)).prompt?.kind === 'monster'
  }
  if (!near) return console.warn(`SHOT SKIPPED ${name}: never reached a monster`)
  const before = await level(page)
  const asked: string[] = []
  await (quiet ? (_p: Page, _n: string, fn: () => Promise<unknown>) => fn() : shot)(page, name, async () => {
    await page.waitForTimeout(700)
    const fight = page.getByRole('dialog', { name: new RegExp(T('battle.title', { name: '' }).trim()) })
    for (let k = 0; k < 15 && !(await fight.isVisible()); k++) {
      if ((await state(page)).prompt?.kind === 'monster') await page.keyboard.press('e') // only while it's in reach
      await fight.waitFor({ timeout: 1000 }).catch(() => undefined)
    }
    await expect(fight).toBeVisible()
    let missed = !missFirst
    const back = page.getByRole('button', { name: T('battle.backToVillage') })
    for (let i = 0; i < 30 && !(await back.count()); i++) {
      await page.waitForTimeout(1600) // a moment to read the question
      if (missed || !(missed = await answerWrong(page))) asked.push(await answerRight(page))
      await page.waitForTimeout(1500) // the attack lands, damage and rewards show
      const cont = page.getByRole('button', { name: T('battle.continue') })
      if (await cont.count()) {
        await page.waitForTimeout(1500)
        await cont.click({ timeout: 3000 }).catch(() => undefined) // gone if the victory cutscene took over
      } else await back.waitFor({ timeout: 10_000 }).catch(() => undefined) // no next question: the victory is on its way
    }
    await page.waitForTimeout(3500) // Victory, XP and gold (and a level-up if it comes)
  })
  const back = page.getByRole('button', { name: T('battle.backToVillage') })
  if (await back.isVisible().catch(() => false)) await back.click()
  else await page.keyboard.press('Escape')
  await page.waitForTimeout(1500)
  subjects[name] = asked
  if (!quiet) writeFileSync(SUBJECTS, JSON.stringify(subjects, null, 2))
  if (!quiet && (await level(page)) > before) copyFileSync(`${RECORDINGS}${name}.mp4`, `${RECORDINGS}${levelUpAs}.mp4`)
}

export async function sailTo(page: Page, to: string, name?: string) {
  const go = async () => {
    await page.evaluate((p) => (window as unknown as { __game: { setState: (s: object) => void } }).__game.setState({ travel: { to: p } }), to)
    await page.waitForFunction((p) => (window as unknown as { __place: { getState: () => { place: string } } }).__place.getState().place === p, to, { timeout: 60_000 })
    await page.waitForTimeout(3500)
  }
  if (name) await shot(page, name, go)
  else await go()
  await world(page, to)
}

/** The story begins: Tok Rowan (tile 12, 29) tells it, and the first quest appears in the tracker. */
export async function elder(page: Page, name = 'tt-npc') {
  for (let i = 0; i < 8 && (await state(page)).prompt?.kind !== 'npc'; i++) {
    await page.waitForTimeout(1200)
    await tap(page, { x: 12.5, y: 29.5 })
    await promptIs(page, 'npc').catch(() => undefined)
  }
  await page.waitForTimeout(1000)
  await shot(page, name, async () => {
    await page.waitForTimeout(600)
    await page.keyboard.press('e') // the name tag and the gold button both say "talk to": E is the game's own key for it
    const talk = page.getByRole('dialog', { name: T('npc.elder.name') })
    await expect(talk).toBeVisible()
    for (let i = 0; i < 4 && (await talk.count()); i++) {
      await page.waitForTimeout(2600)
      await talk.getByRole('button', { name: new RegExp(`${T('common.next')}|${T('common.close')}`) }).first().click()
    }
    await page.waitForTimeout(2500) // the quest appears in the tracker
  })
}

export type Step = { kind: string; text: string; options?: { id: string; text: string }[]; answer?: string; answer_text?: string }
export const lessonOf = (file: string) => (JSON.parse(readFileSync(new URL(`../../../../content/courses/${file}`, import.meta.url), 'utf8')) as { units: { lessons: { steps: Step[] }[] }[] }).units[0].lessons[0].steps

type Rpc = (fn: string, args?: object) => Promise<{ data: unknown; error: { message: string } | null }>
/** Calls a server function through the game's own signed-in client (as the e2e tests do). */
export const rpc = (page: Page, fn: string, args: object = {}) =>
  page.evaluate(
    async ([f, a]) => {
      const { supabase } = (await import('/src/services/supabase.ts' as string)) as { supabase: { rpc: Rpc } }
      const r = await supabase.rpc(f as string, a as object)
      return { data: r.data, error: r.error?.message ?? null }
    },
    [fn, args] as const,
  )

// The real harvest nodes, from the newest migration that lists them (scripts/gen-nodes.py).
const migrations = new URL('../../../../supabase/migrations/', import.meta.url)
const nodesSql = readFileSync(new URL(readdirSync(migrations).filter((f) => f.endsWith('_harvest_nodes.sql')).sort().at(-1)!, migrations), 'utf8')
export const nodes = (place: string, kind: string) => [...nodesSql.matchAll(new RegExp(`\\('${place}', (\\d+), (\\d+), '${kind}'`, 'g'))].map((m) => ({ x: +m[1], y: +m[2] }))

/** Clicks the middle of a tile exactly (building needs the very tile, so no clamping). */
export async function tapTile(page: Page, x: number, y: number) {
  const pt = await page.evaluate((q) => (window as unknown as { __world: { screenOf: (r: { x: number; y: number }) => { x: number; y: number } } }).__world.screenOf(q), { x: x + 0.5, y: y + 0.5 })
  await page.mouse.click(pt.x, pt.y)
}

export const setGame = (page: Page, s: object) => page.evaluate((st) => (window as unknown as { __game: { setState: (x: object) => void } }).__game.setState(st), s)

