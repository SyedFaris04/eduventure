import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { byId, rightAnswer } from '../rls/answers'
import { expectFits, newPlayer } from './helpers'

// Class challenges (decision #97): the owner's admin account is the teacher (and the student's parent). It makes a
// class on the Teacher page and starts a class goal; a new teen player in the class gives a right answer and sees the
// class total move in the Event Hub; the teacher's card shows it too. The Event Hub card and the teacher's card (a dev
// lab with 30 stand-in students) fit phones held sideways. Cleanup ends the challenge, archives the class and removes
// the child's link.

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
const CLASS = 'Kelas Cabaran Sains Lima Bestari'
const client = (token?: string) =>
  createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    ...(token ? { global: { headers: { Authorization: `Bearer ${token}` } } } : {}),
  })
let admin: SupabaseClient | null = null
let classId = ''
let childId = ''

test.afterAll(async () => {
  if (!admin) return
  const ch = (await admin.rpc('class_challenge', { p_class: classId })).data as { id: string } | null
  if (ch) await admin.rpc('end_class_challenge', { p_event: ch.id })
  if (classId) await admin.rpc('archive_class', { p_class: classId })
  if (childId) await admin.rpc('remove_child', { p_child: childId })
})

const tokenOf = (page: Page) =>
  page.evaluate(() => {
    const k = Object.keys(localStorage).find((x) => x.startsWith('sb-') && x.endsWith('-auth-token'))!
    const s = JSON.parse(localStorage.getItem(k)!) as { access_token: string; user: { id: string } }
    return { token: s.access_token, uid: s.user.id }
  })

async function audit(page: Page, name: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).exclude('canvas').analyze()
  const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id} (${v.impact}): ${v.help}`)
  expect.soft(bad, `${name}: accessibility problems`).toEqual([])
}

async function fitsSideways(page: Page, name: string) {
  const desk = page.viewportSize()!
  for (const size of SIZES) {
    await page.setViewportSize(size)
    await expectFits(page, `${name} at ${size.width} × ${size.height}`)
    await page.screenshot({ path: `test-results/class-${name.replace(/\W+/g, '-')}-${size.width}x${size.height}.png` })
  }
  await page.setViewportSize(desk)
  await audit(page, name)
}

test('a teacher sets a class goal; a student answers right and sees the class total move', async ({ browser }) => {
  test.setTimeout(300_000)
  const teacher = await (await browser.newContext()).newPage()
  const student = await (await browser.newContext()).newPage()

  // The teacher signs in and makes the class on the Teacher page.
  await teacher.goto('/login')
  await teacher.getByLabel('Email').fill(env.TEST_ADMIN_EMAIL)
  await teacher.getByLabel('Password', { exact: true }).fill(env.TEST_ADMIN_PASSWORD)
  await teacher.getByRole('button', { name: 'Log in' }).click()
  await expect(teacher).not.toHaveURL(/\/login/)
  const { token } = await tokenOf(teacher)
  admin = client(token)
  await teacher.goto('/teacher')
  await teacher.getByLabel('Class name').fill(CLASS)
  await teacher.getByRole('button', { name: 'Create class' }).click()
  await expect(teacher.getByRole('region', { name: 'Class challenge' })).toBeVisible({ timeout: 20_000 })
  const made = ((await admin.rpc('my_classes')).data as { id: string; name: string; code: string }[]).find((c) => c.name === CLASS)!
  classId = made.id

  // A new teen joins the class (approved by the teacher's account as the parent).
  await newPlayer(student, { year: String(new Date().getFullYear() - 15), name: 'Class Pupil' })
  const me = await tokenOf(student)
  childId = me.uid
  const pupil = client(me.token)
  const ask = (await pupil.rpc('request_guardian_code')).data as { code: string }
  expect((await admin.rpc('approve_child', { p_code: ask.code, p_confirm: true })).error).toBeNull()
  expect((await pupil.rpc('join_class', { p_code: made.code })).error).toBeNull()

  // The question the pupil will answer decides the subject, so the answer counts.
  const { data: battle } = await pupil.rpc('start_encounter', { p_monster: 'hornbill' })
  const q = byId.get(battle.question.id)!

  // The teacher starts a class goal for that subject from the card.
  await teacher.reload()
  await teacher.getByRole('button', { name: `Open ${CLASS}` }).click()
  const card = teacher.getByRole('region', { name: 'Class challenge' })
  await card.getByRole('radio', { name: 'Class goal' }).click()
  await card.getByRole('combobox', { name: 'Subject' }).selectOption(q.subject)
  await card.getByRole('button', { name: 'Start the challenge' }).click()
  await expect(card.getByText('Class: 0 of 10')).toBeVisible({ timeout: 15_000 })

  // The pupil answers right; the class total moves in their Event Hub and on the teacher's card.
  await student.waitForTimeout(1600)
  expect((await pupil.rpc('answer_question', { p_encounter: battle.encounter_id, p_answer: rightAnswer(q.id) })).error).toBeNull()
  await pupil.rpc('flee_encounter', { p_encounter: battle.encounter_id })
  await student.goto('/events')
  const hub = student.getByRole('heading', { name: `Class challenge · ${CLASS}` })
  await expect(hub).toBeVisible({ timeout: 20_000 })
  await expect(student.getByText('Your class: 1 of 10')).toBeVisible()
  await expect(student.getByText('Your right answers: 1 (3 to share the reward)')).toBeVisible()
  await fitsSideways(student, 'event hub')
  await teacher.reload()
  await teacher.getByRole('button', { name: `Open ${CLASS}` }).click()
  await expect(teacher.getByRole('region', { name: 'Class challenge' }).getByText('Class: 1 of 10')).toBeVisible({ timeout: 15_000 })
})

test("the teacher's card fits a phone held sideways, live with 30 students and as the form", async ({ page }) => {
  await page.goto('/dev/class-challenge')
  await expect(page.getByText('Class: 127 of 300')).toBeVisible()
  await fitsSideways(page, 'teacher card live')
  await page.goto('/dev/class-challenge?form')
  await expect(page.getByRole('button', { name: 'Start the challenge' })).toBeVisible()
  await fitsSideways(page, 'teacher card form')
})
