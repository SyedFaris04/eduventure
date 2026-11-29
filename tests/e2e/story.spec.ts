import { expect, test } from '@playwright/test'
import { enterWorld, newPlayer, walkUntil } from './helpers'

// Chapter two needs all of chapter one (the Guardian boss included), so this test stands in a chapter-two story
// for the server's answer and checks the island side: Dr. Aisyah stands there, tells her part, and the talk is sent.
const CHAPTER_ONE = ['gh_arrival', 'gh_supplies', 'gh_corruption', 'gh_crystal', 'gh_voyage']
const station = (step: number) => ({
  quest: {
    id: 'sc_station', chapter: 'science_island', giver: 'scientist', step, progress: 0,
    steps: [{ kind: 'talk', target: 'scientist', amount: 1 }, { kind: 'win', target: 'science_island', amount: 2 }, { kind: 'talk', target: 'scientist', amount: 1 }],
  },
  done: CHAPTER_ONE,
})

test('chapter two: Dr. Aisyah on Science Island starts the Withering Forest', async ({ page }) => {
  test.setTimeout(180_000)
  await newPlayer(page)
  const sent: unknown[] = []
  await page.route('**/rest/v1/rpc/story_sync', async (route) => {
    const body = route.request().postDataJSON() as { p_event: string | null; p_target: string | null }
    sent.push(body)
    await route.fulfill({ json: station(body.p_event === 'talk' && body.p_target === 'scientist' ? 2 : 1) })
  })
  await page.evaluate(() => localStorage.setItem('eduventure.place', 'science_island'))
  await page.goto('/home')
  await enterWorld(page)

  const tracker = page.getByRole('button', { name: /Open the quest list/ })
  await expect(tracker).toContainText('The Research Station')
  await expect(tracker).toContainText('Go and see Dr. Aisyah')

  // Her research station is by the town path, a few steps from the jetty.
  await walkUntil(page, { x: 24.5, y: 51.5 }, 'npc', 'scientist')
  await page.keyboard.press('e')
  const talk = page.getByRole('dialog', { name: 'Dr. Aisyah' })
  await expect(talk).toContainText('You must be the Knowledge Guardian')
  await talk.getByRole('button', { name: 'Close' }).last().click()
  await expect.poll(() => sent).toContainEqual({ p_event: 'talk', p_target: 'scientist' })
  await expect(tracker).toContainText('Calm confused monsters in Science Island: 0/2')
})
