import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

// Playwright doesn't load .env files: read the owner's admin account (never committed).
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

const NAME = 'E2E check event'
const kl = (ms: number) => new Date(Date.now() + ms + 8 * 3_600_000).toISOString().slice(0, 16)

test('an admin makes a draft event, previews it on the Event Hub, then deletes it', async ({ page }) => {
  test.setTimeout(120_000)
  page.on('dialog', (d) => void d.accept())
  await page.goto('/login')
  await page.getByLabel('Email').fill(env.TEST_ADMIN_EMAIL)
  await page.getByLabel('Password', { exact: true }).fill(env.TEST_ADMIN_PASSWORD)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).not.toHaveURL(/\/login/)

  await page.goto('/admin')
  const events = page.getByRole('region', { name: 'Events' })
  await events.getByRole('button', { name: 'New event' }).click()
  const form = events.getByRole('form', { name: 'Event form' })
  await form.getByLabel('Name (English)').fill(NAME)
  await form.getByLabel('Name (Malay)').fill('Acara semakan E2E')
  await form.getByLabel('Description (English)').fill('Made by the browser test; deleted at its end.')
  await form.getByLabel('Description (Malay)').fill('Dibuat oleh ujian pelayar; dipadam di hujungnya.')
  await form.getByLabel('Starts (Malaysia time)').fill(kl(-60_000))
  await form.getByLabel('Ends (Malaysia time)').fill(kl(24 * 3_600_000))
  await form.getByLabel('Target').fill('2')
  await form.getByLabel('XP').fill('10')
  await form.getByRole('button', { name: 'Save draft' }).click()

  const row = events.getByRole('listitem', { name: NAME })
  await expect(row.getByText('Draft')).toBeVisible()
  try {
    await row.getByRole('button', { name: 'Preview' }).click()
    await expect(row.getByText('Previewing')).toBeVisible()

    await page.goto('/events')
    await expect(page.getByText(NAME)).toBeVisible()
    await expect(page.getByText('Preview (only you can see this)')).toBeVisible()
    await expect(page.getByText('Answer 2 questions correctly')).toBeVisible()

    await page.goto('/admin')
    await row.getByRole('button', { name: 'Stop preview' }).click()
    await expect(row.getByText('Previewing')).toHaveCount(0)
  } finally {
    if (!page.url().endsWith('/admin')) await page.goto('/admin')
    if (await row.getByRole('button', { name: 'Stop preview' }).count()) await row.getByRole('button', { name: 'Stop preview' }).click()
    await row.getByRole('button', { name: 'Delete' }).click()
    await expect(events.getByRole('listitem', { name: NAME })).toHaveCount(0)
  }
})
