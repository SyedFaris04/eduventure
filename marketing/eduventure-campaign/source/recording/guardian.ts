import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'

// Teenage test players need a parent's approval to have friends: the owner's admin account (TEST_ADMIN_* in
// .env.test.local) approves them, as the game requires, and removes the link after the session.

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

/** Call in beforeAll. */
export async function signInAdmin() {
  const { error } = await admin.auth.signInWithPassword({ email: env.TEST_ADMIN_EMAIL, password: env.TEST_ADMIN_PASSWORD })
  if (error) throw error
}

/** Call in afterAll: the admin stops being these players' parent (the accounts stay, marked as test accounts). */
export async function releaseChildren() {
  for (const id of children) await admin.rpc('remove_child', { p_child: id })
}

/** The admin account approves the signed-in player on this page as its parent. */
export async function approve(page: Page) {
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
