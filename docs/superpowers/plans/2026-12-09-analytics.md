# Phase 9: launch-ready numbers and real frame rates — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/admin` → Player numbers shows event participation, learning gains and frame rates from real play, as totals for real players only.

**Architecture:** Two small daily totals tables, filled as things happen: a trigger on `topic_mastery` adds level-ups, and a `note_frame_rate` function adds readings the world sends. Event participation is counted on each call from tables that already record it. `admin_stats` returns all three, and `PlayerNumbers` shows them.

**Tech Stack:** Supabase Postgres (migrations, `security definer` functions, a trigger), React 19 + TanStack Query, R3F `useFrame`, vitest, Capacitor core.

**Spec:** `docs/superpowers/specs/2026-12-09-analytics-design.md`

## Global Constraints

- **Real players:** no `test: true` in user metadata, and account made on or after 5 Dec 2026 (Malaysia time), exactly as `admin_stats`' `real_players` (decisions #84, #85). Days are Malaysia days (`Asia/Kuala_Lumpur`).
- **Totals only:** no player id beside a level-up or a reading. No device model, GPU name, browser string or screen size is stored.
- **Function rules:** `security definer`, `set search_path = ''`, nothing executable by anon. Internal helpers are revoked from authenticated. The new tables have RLS on and are revoked from public, anon and authenticated.
- **Every database change is a migration.** Never edit an applied one.
- **`/admin` is English only.** The privacy page is English and Malay, with the same number of items in each section.
- **The trigger runs on every answer:** when the level doesn't rise, it does no table reads.
- **Frame rates:**
  - bands `under_20`, `20_29`, `30_44`, `45_plus`; fps clamped to 1–240;
  - one reading per player per 5 minutes;
  - warm-up 20 s, window 30 s, one reading per graphics level per visit.
- **Device:** touch (`(pointer: coarse)`) with the shorter screen side under 600 px is a `phone`; other touch is a `tablet`; everything else is a `desktop`. Platform is `android` in the Android app, else `web`.
- **Counted level-ups:** only rises into `improving`, `confident` or `mastered`.

## Review Focus

1. Auto quality changes level in the middle of a 30-second window. The reading must belong to one level, so the window restarts (Task 3 test).
2. The tab is hidden, the phone locks, or a battle stops the frame loop, then play resumes. The long first frame must not count as a slow frame (Task 3 test: gaps over 250 ms are dropped).
3. `note_frame_rate` fails (offline, signed out, refused). The world must never show an error or throw (Task 3 test).
4. A festival or challenge that started before the shown days and is still running must be listed, since it overlaps the days (Task 2 SQL case).
5. A topic jumps two levels at once (Exploring straight to Confident). It counts once, for the level reached (Task 1 SQL case).

---

### Task 1: Counting on the server (level-ups and frame-rate readings)

**Files:**
- Create: `supabase/migrations/20261209130000_analytics.sql`
- Create: `tests/sql/analytics-ok.sql`
- Create: `src/features/learning/masteryCases.test.ts`

**Interfaces:**
- Produces:
  - Tables:
    - `public.level_ups(day date, level text check in ('improving','confident','mastered'), n int not null default 0, primary key (day, level))`;
    - `public.frame_rates(day date, platform text check in ('web','android'), device text check in ('phone','tablet','desktop'), quality text check in ('low','normal','high'), band text check in ('under_20','20_29','30_44','45_plus'), n int not null default 0, primary key (day, platform, device, quality, band))`;
    - `public.frame_rate_noted(user_id uuid primary key references auth.users on delete cascade, at timestamptz not null)`.
  - `public.is_real_player(p_user uuid) returns boolean`: internal, revoked from authenticated.
  - `public.mastery_level(p_attempts int, p_mastery numeric, p_strength_days numeric) returns text`: immutable, mirrors `masteryLevel` in `src/features/learning/mastery.ts`, revoked from public, anon and authenticated.
  - Trigger `topic_mastery_level_up`: after insert or update on `public.topic_mastery`, function `public.count_level_up()` (security definer).
  - `public.note_frame_rate(p_platform text, p_device text, p_quality text, p_fps int) returns void`: granted to authenticated only. A value outside the lists raises `'Bad reading'` (errcode `22023`). Readings from non-real players, and a second reading within 5 minutes, return quietly without storing.

- [ ] **Step 1: Write the SQL check `tests/sql/analytics-ok.sql`.**
  - Follow `class-ok.sql`'s pattern: a `do` block using the newest test accounts, and `set_config('request.jwt.claims', …)` to act as a player. It ends with `raise exception 'analytics-ok: ok=% fails=% (rolled back)'`.
  - **To play a real player inside the rolled-back block:** `update auth.users set raw_user_meta_data = raw_user_meta_data - 'test', created_at = now() where id = u1` (checked: this works from `db query`).
  - Put the level cases in a block marked `-- level cases start` / `-- level cases end`. One row per line in the form `(attempts, mastery, strength_days, 'level'),`, covering:
    - `(0, 0.5, 1, 'not_started')`, `(2, 0.75, 1, 'exploring')`, `(3, 0.4, 1, 'learning')`, `(3, 0.6, 1, 'improving')`;
    - `(4, 0.75, 3, 'confident')`, `(4, 0.75, 2.99, 'improving')`, `(6, 0.85, 7, 'mastered')`, `(5, 0.9, 7, 'confident')`;
    - `(6, 0.85, 6.99, 'confident')`, `(6, 0.84, 7, 'confident')`, `(10, 0.59, 30, 'learning')`.
  - **Failing names** (each a `v_fails` entry):
    - `level <case>`: `mastery_level` gives each case's level.
    - `rise counted`: u1 (real) inserts a `topic_mastery` row that is already Improving → `level_ups` for today's `improving` goes up by 1.
    - `same level not counted`: updating the row while it stays Improving adds nothing.
    - `fall not counted`: dropping it to Learning adds nothing.
    - `into learning not counted`: a rise from Exploring to Learning adds nothing.
    - `jump counted once`: Exploring straight to Confident adds 1 to `confident` only (Review Focus 5).
    - `test player not counted`: the same rise by u2 (still test-marked) adds nothing.
    - `reading stored`: u1's `note_frame_rate('web','phone','low',25)` adds 1 to `(today, web, phone, low, 20_29)`.
    - `5 minutes`: u1's second reading at once adds nothing.
    - `band edges`: after `delete from frame_rate_noted`, 19 goes to `under_20`, 30 to `30_44`, 45 to `45_plus`, and 999 is clamped into `45_plus`.
    - `test reading dropped`: u2's reading adds nothing.
    - `bad reading`: `note_frame_rate('ios','phone','low',30)` raises `Bad reading`.

- [ ] **Step 2: Write `src/features/learning/masteryCases.test.ts`.**
  - It reads `tests/sql/analytics-ok.sql` with `fs`, takes the lines between the two markers, and parses each with `/\((\d+), ([\d.]+), ([\d.]+), '(\w+)'\)/`.
  - Test `the SQL level cases match the app's levels`:
    - at least 11 cases were found;
    - for each case, `masteryLevel({ attempts, mastery, strength_days, … })` equals its level. Fill the other `TopicRow` fields with any values.

- [ ] **Step 3: Run both and see them fail.**
  - Run: `npx supabase db query --remote --yes -f tests/sql/analytics-ok.sql`
    Expected: fails on the missing function `mastery_level` (an error other than `analytics-ok: ok=t`).
  - Run: `npx vitest run src/features/learning/masteryCases.test.ts`
    Expected: PASS. It checks the app side, which already exists. It only guards against the two sides drifting apart, so it may pass first; ledger that.

- [ ] **Step 4: Write `supabase/migrations/20261209130000_analytics.sql`.**
  - **What goes in:** the three tables, `is_real_player`, `mastery_level`, `count_level_up` with its trigger, and `note_frame_rate`, with grants as in Interfaces.
  - **`count_level_up`:**
    - compares `mastery_level(new…)` with the old row's level (`'not_started'` on insert), by its position in `not_started, exploring, learning, improving, confident, mastered`;
    - only when the new position is higher and the new level is one of the three counted does it call `is_real_player(new.user_id)`;
    - then it upserts `level_ups(day, level)` with `n = n + 1`.
  - **`note_frame_rate`:** checks the values, then `is_real_player(auth.uid())`, then the 5-minute rule (upsert `frame_rate_noted`), then upserts `frame_rates` with `n = n + 1`.
  - Then run: `npx supabase db push --remote --yes`

- [ ] **Step 5: Run the checks and see them pass.**
  - Run: `npx supabase db query --remote --yes -f tests/sql/analytics-ok.sql`
    Expected: `analytics-ok: ok=t fails={}`
  - Run: `npx supabase db query --remote --yes -f tests/sql/security-ok.sql`
    Expected: `"problems": 0`
  - Run: `npx vitest run src/features/learning`
    Expected: all pass.

- [ ] **Step 6: Commit.**
  ```bash
  git add supabase/migrations/20261209130000_analytics.sql tests/sql/analytics-ok.sql src/features/learning/masteryCases.test.ts
  git commit -m "feat(analytics): count level-ups and frame-rate readings as daily totals"
  ```

### Task 2: `admin_stats` reports events, level-ups and frame rates

**Files:**
- Create: `supabase/migrations/20261209130100_analytics_stats.sql`
- Modify: `tests/sql/analytics-ok.sql` (event and report cases)
- Create: `tests/rls/analytics.test.ts`

**Interfaces:**
- Consumes: Task 1's tables and `is_real_player`.
- Produces: `admin_stats(p_days int default 14)` re-created, starting from its body in `20261209120100_class_challenge_teacher.sql`. It adds three things:
  - each `days[]` item gains `level_ups: { improving: int, confident: int, mastered: int }`;
  - a top-level `events`: `[{ id, kind: 'festival'|'challenge', festival_kind: string|null, expedition: string|null, name_en: string|null, starts_at, ends_at, status, played: int, took_part: int, finished: int }]`, newest start first;
  - a top-level `frame_rates`: `[{ platform, device, quality, readings: int, bands: { under_20: int, '20_29': int, '30_44': int, '45_plus': int } }]` over the shown days, ordered by platform, device and quality.

- [ ] **Step 1: Add the report cases to `analytics-ok.sql`.**
  - **Set-up:** inside the block, make u1 real. Insert a published, non-test challenge event `an_test_ch` that started 20 days ago and ends in 5 days, with one `answer_correct` goal. Give u1 a contribution, a reward row and play minutes today.
  - **Failing names:**
    - `old running event listed`: as admin, `admin_stats(14)`'s `events` has `an_test_ch` (Review Focus 4) with `took_part ≥ 1`, `finished ≥ 1` and `played ≥ 1`;
    - `test event left out`: the same event with `test_only = true` is not listed;
    - `class left out`: no `kind = 'class'` event is listed;
    - `treasure took part`: a Lost Treasure event (an event with `expedition` set) counts u1 through an `expedition_players` row;
    - `festival took part`: a festival event row counts u1 through a `player_missions` row of a template whose `festival_kind` matches, `period_start` inside the festival's dates, and progress over 0. `finished` counts it once `claimed_at` is set;
    - `level_ups in days`: today's `days[0].level_ups.improving` equals today's `level_ups` row;
    - `frame_rates listed`: after u1's reading, `frame_rates` has the row `web/phone/low` with `readings ≥ 1` and `bands.20_29 ≥ 1`.
  - **Acting as admin:** `set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true)`.

- [ ] **Step 2: Write `tests/rls/analytics.test.ts`.**
  - Use `stats.test.ts`'s client set-up and a test-marked guest. Tests:
    - `a player can send a reading, and a test player's reading isn't counted`: `note_frame_rate('web','desktop','normal',60)` → no error, and the admin's `frame_rates` total for `web/desktop/normal` is unchanged;
    - `a bad reading is refused`: `note_frame_rate('web','watch','normal',60)` → error message `Bad reading`;
    - `players can't read the totals`: a `select` on `level_ups`, `frame_rates` and `frame_rate_noted` returns an error or no rows;
    - `admin_stats has events, level-ups and frame rates`: `Array.isArray(events)` and `Array.isArray(frame_rates)`, and `days[0].level_ups` has the three numbers.
  - Don't send a reading from an unmarked account: its totals can't be removed afterwards.

- [ ] **Step 3: Run and see them fail.**
  - Run: `npx supabase db query --remote --yes -f tests/sql/analytics-ok.sql`
    Expected: `analytics-ok: ok=f` listing the report cases.
  - Run: `npx vitest run --config vitest.rls.config.ts tests/rls/analytics.test.ts`
    Expected: the `admin_stats` test fails (`events` is undefined).

- [ ] **Step 4: Write `20261209130100_analytics_stats.sql`.**
  - Re-create `admin_stats` from the latest body: extract it with Python, as earlier phases did, and add CTEs. Keep everything it returns today.
  - **Which events:** an event is in the shown days when it is published, not `test_only`, of kind `festival` or `challenge`, and its time overlaps `[v_from, v_today]`. Its end is `least(ends_at, ended_early_at)`.
  - **`played`:** distinct real players in `play_minutes` from its start date to the earlier of its end date and today.
  - **`took_part`:**
    - a challenge with `expedition` set: `expedition_players`;
    - any other challenge: distinct users in `event_contributions`;
    - a festival: `player_missions` joined to `mission_templates` on `festival_kind`, with `period_start` between the festival's first and last Malaysia day and `progress > 0`.
  - **`finished`:** a challenge counts `event_rewards`; a festival counts the same missions with `claimed_at` set. All three numbers count real players only.
  - Then run: `npx supabase db push --remote --yes`

- [ ] **Step 5: Run the checks and see them pass.**
  - Run: the SQL check
    Expected: `analytics-ok: ok=t fails={}`
  - Run: the rls test
    Expected: `Tests  4 passed (4)`
  - Run: `npx vitest run --config vitest.rls.config.ts tests/rls/stats.test.ts`
    Expected: all pass, since the old numbers are unchanged.
  - Run: `security-ok.sql`
    Expected: `problems: 0`.

- [ ] **Step 6: Commit.**
  ```bash
  git add supabase/migrations/20261209130100_analytics_stats.sql tests/sql/analytics-ok.sql tests/rls/analytics.test.ts
  git commit -m "feat(analytics): admin_stats reports events, level-ups and frame rates"
  ```

### Task 3: The world sends frame-rate readings

**Files:**
- Create: `src/world3d/frameRate.ts`
- Create: `src/world3d/frameRate.test.ts`
- Modify: `src/world3d/World3D.tsx` (in `useFrame`, right after `sampleAutoQuality(delta * 1000)`)

**Interfaces:**
- Consumes: `note_frame_rate` (Task 1); `QualityLevel` from `./quality`; `qualityLevel` and `useQuality` from `./qualityStore`.
- Produces (in `src/world3d/frameRate.ts`):
  - `export type FrameReading = { platform: 'web' | 'android'; device: 'phone' | 'tablet' | 'desktop'; quality: QualityLevel; fps: number }`
  - `export function createFrameRateSampler(opts?: { warmupMs?: number; windowMs?: number; maxGapMs?: number }): { sample(dtMs: number, level: QualityLevel): { quality: QualityLevel; fps: number } | null }`. The defaults are 20000, 30000 and 250.
  - `export function deviceKind(): FrameReading['device']`
  - `export function platformKind(): FrameReading['platform']`: `Capacitor.getPlatform() === 'android'`.
  - `export function noteFrameRate(r: FrameReading): Promise<void>`: calls the RPC and never rejects.
  - `export function sampleFrameRate(dtMs: number, level: QualityLevel): void`: one sampler for the whole visit, at module level like Auto's monitor in `qualityStore.ts`. It sends each reading through `noteFrameRate`.

- [ ] **Step 1: Write the failing tests in `frameRate.test.ts`.**
  - `waits 20 s, then reads 30 s at one level`: feed 16.7 ms frames at `'normal'`. Nothing is returned before 50 s of frame time. After that, one result `{ quality: 'normal', fps: 60 }`.
  - `one reading per level per visit`: after that, another 60 s at `'normal'` returns nothing. Then 30 s at `'low'` with 40 ms frames returns `{ quality: 'low', fps: 25 }`.
  - `a level change restarts the window`: after warm-up, 20 s at `'normal'` then 30 s at `'low'` returns only `{ quality: 'low', … }`. No `'normal'` reading appears (Review Focus 1).
  - `long gaps don't count as slow frames`: after warm-up, a 5000 ms frame among 16.7 ms frames is left out, so the reading is 60 (Review Focus 2).
  - `device kinds`: stub `matchMedia` and `screen`:
    - coarse, 390 × 844 → `phone`;
    - coarse, 820 × 1180 → `tablet`;
    - fine, 1920 × 1080 → `desktop`.
  - `a failed send never throws`: mock `supabase.rpc` to reject. `await noteFrameRate({...})` resolves (Review Focus 3).
  - `sends the reading with its platform and device`: mock `supabase.rpc`. `sampleFrameRate` fed 50 s of 16.7 ms frames → the rpc is called once with `('note_frame_rate', { p_platform: 'web', p_device: 'desktop', p_quality: 'normal', p_fps: 60 })`.
  - Use `vi.resetModules()` to get a fresh module-level sampler where needed.

- [ ] **Step 2: Run and see them fail.**
  Run: `npx vitest run src/world3d/frameRate.test.ts`
  Expected: FAIL, because the module doesn't exist.

- [ ] **Step 3: Implement `frameRate.ts` and hook it into `World3D.tsx`.**
  - **What counts as a frame:** frames longer than `maxGapMs` are dropped, and the warm-up counts only kept frame time.
  - **The reading:** `fps = Math.round(frames / (windowTime / 1000))`.
  - **The hook:** in `World3D.tsx`, add `sampleFrameRate(delta * 1000, qualityLevel(useQuality.getState()))`. A covered world (`frameloop 'never'`) gives no frames, so it needs no extra check.

- [ ] **Step 4: Run and see them pass.**
  - Run: `npx vitest run src/world3d`
    Expected: all pass.
  - Run: `npx tsc -b`
    Expected: no output.

- [ ] **Step 5: Commit.**
  ```bash
  git add src/world3d/frameRate.ts src/world3d/frameRate.test.ts src/world3d/World3D.tsx
  git commit -m "feat(analytics): the world sends one frame-rate reading per graphics level a visit"
  ```

### Task 4: `/admin` sections, the privacy line and the docs

**Files:**
- Modify: `src/features/admin/PlayerNumbers.tsx`
- Modify: `src/features/admin/PlayerNumbers.test.tsx`
- Modify: `src/features/privacy/privacyText.ts`
- Modify: `src/features/privacy/Privacy.test.tsx`
- Modify:
  - `docs/decisions.md` (#98);
  - `docs/CHANGELOG.md`;
  - `docs/TECHNICAL_ARCHITECTURE.md`;
  - `docs/IMPROVEMENT_ROADMAP.md` (Phase 9 status, and R2 and the frame-rate work as waiting);
  - `docs/PRODUCT_AUDIT.md` (A1 status).

**Interfaces:**
- Consumes: the `admin_stats` shape from Task 2.

- [ ] **Step 1: Write the failing tests.**
  - In `PlayerNumbers.test.tsx`, extend the `stats.current` fixture with `events`, `frame_rates` and `days[].level_ups`:
    - `shows events with who took part out of who played`: heading `Events`. An event `{ name_en: 'Fractions Week', played: 40, took_part: 12, finished: 5, … }` shows `Fractions Week` and `12 of 40 who played (30%)` and `5`. A festival with `name_en: null, festival_kind: 'raya'` shows `Ramadan and Hari Raya`.
    - `shows learning gains per day`: heading `Learning gains`. A day `{ active: 4, level_ups: { improving: 6, confident: 2, mastered: 1 } }` shows `6`, `2`, `1` and `2.3` per player, since 9 ÷ 4 is rounded to one place.
    - `shows frame rates by platform, device and setting`: heading `Frame rates`. A row `{ platform: 'android', device: 'phone', quality: 'low', readings: 10, bands: { under_20: 3, '20_29': 5, '30_44': 2, '45_plus': 0 } }` shows `Android app`, `Phone`, `Low`, `10`, `30%`, `50%`, `20%` and `0%`.
    - `each new section says plainly when it is empty`: the texts `No events in these days.`, `No level-ups yet.` and `No readings yet.`
  - In `Privacy.test.tsx`, add `expect(screen.getByText(/how smoothly the 3D world runs/)).toBeTruthy()`. The existing test that English and Malay have the same shape must still pass.

- [ ] **Step 2: Run and see them fail.**
  Run: `npx vitest run src/features/admin/PlayerNumbers.test.tsx src/features/privacy`
  Expected: the five new assertions fail.

- [ ] **Step 3: Implement.**
  - **`PlayerNumbers`:**
    - three `h3` sections under the existing day table, inside the real-players branch. Each table uses `overflow-x-auto`, as the day table does;
    - festival labels: `school_holiday` 'School holidays', `cny` 'Chinese New Year', `raya` 'Ramadan and Hari Raya', `merdeka` 'Merdeka', `deepavali` 'Deepavali';
    - platform labels: `web` 'Web', `android` 'Android app';
    - device labels: 'Phone', 'Tablet', 'Computer';
    - setting labels: 'Low', 'Normal', 'High'.
  - **`privacyText.ts`:** add to "What we keep while you play", in English: `'How smoothly the 3D world runs on your device: frames a second, the graphics setting, and whether it is a phone, tablet or computer. It is kept only as totals that never name anyone.'` Add the same in Malay at the same position. Set `updated` and `UPDATED` to 9 December 2026.
  - **Docs:**
    - decision #98: what is counted, who counts, what is never stored, why there are no live updates yet;
    - a CHANGELOG entry;
    - an architecture section: the tables, the trigger, the sampler;
    - the roadmap's Phase 9 status, with R2 and the frame-rate work waiting for real players and readings;
    - A1's status in PRODUCT_AUDIT.

- [ ] **Step 4: Run and see them pass.**
  - Run: `npx vitest run src/features/admin src/features/privacy`
    Expected: all pass.
  - Run: `npx tsc -b`
    Expected: no output.

- [ ] **Step 5: Commit.**
  ```bash
  git add src/features/admin src/features/privacy docs
  git commit -m "feat(analytics): /admin shows events, learning gains and frame rates; privacy page says so"
  ```
