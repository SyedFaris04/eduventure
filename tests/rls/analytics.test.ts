import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { beforeAll, describe, expect, it } from 'vitest'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const adminEmail = process.env.TEST_ADMIN_EMAIL
const adminPassword = process.env.TEST_ADMIN_PASSWORD
const client = () => createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })

type Bands = Record<'under_20' | '20_29' | '30_44' | '45_plus', number>
type FrameRow = { platform: string; device: string; quality: string; readings: number; bands: Bands }
type Stats = { events: unknown[]; frame_rates: FrameRow[]; days: { level_ups: Record<'improving' | 'confident' | 'mastered', number> }[] }

// Phase 9 (decision #98). Only test-marked accounts send readings here: a real one's reading has no player id, so it
// could never be taken out of the owner's totals again. The rolled-back tests/sql/analytics-ok.sql covers real ones.
describe.skipIf(!url || !adminEmail)('analytics', () => {
  const admin = client()
  let player: SupabaseClient
  const stats = async () => {
    const { data, error } = await admin.rpc('admin_stats')
    if (error) throw error
    return data as Stats
  }
  const readings = (s: Stats, platform: string, device: string, quality: string) =>
    s.frame_rates.find((r) => r.platform === platform && r.device === device && r.quality === quality)?.readings ?? 0

  beforeAll(async () => {
    const { error } = await admin.auth.signInWithPassword({ email: adminEmail!, password: adminPassword! })
    if (error) throw error
    player = client()
    const { error: e2 } = await player.auth.signInAnonymously({ options: { data: { test: true } } })
    if (e2) throw e2
  })

  it("a player can send a reading, and a test player's reading isn't counted", async () => {
    const before = readings(await stats(), 'web', 'desktop', 'normal')
    const { error } = await player.rpc('note_frame_rate', { p_platform: 'web', p_device: 'desktop', p_quality: 'normal', p_fps: 60 })
    expect(error).toBeNull()
    expect(readings(await stats(), 'web', 'desktop', 'normal')).toBe(before)
  })

  it('a bad reading is refused', async () => {
    const { error } = await player.rpc('note_frame_rate', { p_platform: 'web', p_device: 'watch', p_quality: 'normal', p_fps: 60 })
    expect(error?.message).toBe('Bad reading')
  })

  it("players can't read the totals", async () => {
    for (const table of ['level_ups', 'frame_rates', 'frame_rate_noted']) {
      const { data, error } = await player.from(table).select('*').limit(1)
      expect(error !== null || (data ?? []).length === 0, table).toBe(true)
    }
  })

  it('admin_stats has events, level-ups and frame rates', async () => {
    const s = await stats()
    expect(Array.isArray(s.events)).toBe(true)
    expect(Array.isArray(s.frame_rates)).toBe(true)
    for (const k of ['improving', 'confident', 'mastered'] as const) expect(typeof s.days[0].level_ups[k]).toBe('number')
  })
})
