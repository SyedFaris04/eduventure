# The Lost Treasure Expedition Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A treasure-hunt event across the five islands: five clues (worded per age group) whose answers are spots,
server-checked digs that give map fragments, a door on Greenhaven to a private vault, and a once-only cosmetic reward.

**Architecture:** The expedition is a third kind of Phase 4 event (`events.kind = 'expedition'`). Its clues are
content (`content/expeditions/lost-treasure.json` → a generated migration) in tables players can't read. Security
definer functions decide digs, fragments and the vault. The app gets only the current clue's text, never a spot. The
vault is a new private place, entered through a door that the world draws only for a player with all five fragments.

**Tech Stack:**
- React 19, TypeScript 7 (`npx tsc -b`), Tailwind 4 (`short:` variant), TanStack Query, i18next (7 locales);
- three.js / React Three Fiber (`src/world3d`);
- Supabase Postgres (migrations, RLS, `security definer` functions);
- vitest (unit, and server tests with `vitest.rls.config.ts`) and Playwright.

**Spec:** `docs/superpowers/specs/2026-12-07-lost-treasure-design.md` (read it first). Phase 4's event system is in
`docs/superpowers/specs/2026-12-07-event-system-design.md` and `docs/EVENT_SYSTEM.md`.

## Global Constraints

- The standing rules in `CLAUDE.md`:
  - rewards only through `security definer` functions;
  - every DB change is a migration;
  - rules on the server;
  - age rules on the server;
  - every button works;
  - no fake players.
- **The question rules apply to clues:**
  - a clue is published only after a person approves it;
  - every clue has a source, a licence and a learning objective;
  - its answer is never readable by the app before it is found.
- **Text:**
  - the game's own words (buttons, panels, messages) are in all 7 languages;
  - a clue's text and hint are in English and Malay; the other five languages show the English, as event names do
    (Phase 4).
- Every new screen and the vault fit 740 × 360, 640 × 300 and 844 × 390 without page scrolling, and pass the axe check.
- Server tests for every new and changed function; `tests/sql/security-ok.sql` stays at `problems: 0`.
- Test sign-ins pass `test: true` (decision #84). Browser-test guests already do (`navigator.webdriver`).
- **The app never imports `content/expeditions/`.** Only the generator and tests read it, as for questions.
- The clue order is Greenhaven, Science Island, Mathematics Mountains, Technology City, the Language Kingdom.
- **Digs:**
  - a dig counts within 1 tile of the spot (Chebyshev distance ≤ 1);
  - the hint shows after 3 wrong digs on that clue;
  - at most one dig every 2 seconds.
- **Rewards:** the `explorer_hat` (accessory, never sold) and the `treasure_map` museum exhibit, through the
  `treasure_seeker` achievement (goal 1). No XP or gold.
- **The claim window:** a player with all five fragments can open the vault until 7 days after the event's end.
- Malaysia time is UTC+8. Commands run from `C:\dev\eduventure` (`cd /c/dev/eduventure` in Bash).
- **Migrations are pushed with `npx supabase db push --remote --yes`** before any server test that needs them.

## Review Focus

1. **A player reloads into the vault** after the event has ended, or without five fragments (the game remembers the
   last place). They should land on Greenhaven, not be stuck in a vault that can't be opened. (Test in Task 6.)
2. **A clue is fixed in the file while the expedition is live.** It goes back to "in review", but players keep
   playing: review status gates scheduling, not play. (Test in Task 3.)
3. **A double tap on Dig at the right spot** gives one fragment, never two, and never skips the next clue. (Test in
   Task 3.)
4. **A birthday mid-expedition** moves the player into another age group. Their fragments stay and the clue's
   wording changes. (Test in Task 3.)
5. **A player whose app is in Japanese, Chinese, Arabic, French or Spanish** gets the clue in English, not an empty
   text. (Test in Task 3.)

---

## Files

| File | Responsibility |
|---|---|
| `supabase/migrations/20261207110000_expedition.sql` | Tables, columns, the hat, `buy_item`, the achievement, `event_eligible` |
| `content/expeditions/lost-treasure.json` | The expedition: names, the draft event's dates, five clues |
| `scripts/gen-expedition.mjs` | Validates the file and writes the content migration |
| `supabase/migrations/20261207110100_expedition_admin.sql` | Admin: save, schedule, end, clue list, publish |
| `supabase/migrations/20261207110200_expedition_play.sql` | `my_expedition`, `dig`, `open_vault`, `my_events`, `admin_event_report` |
| `src/features/expedition/` | API, Map panel, Dig, door constants, vault panel, vault guard, clue file test |
| `src/game/maps/treasure_vault.ts` | The vault map |
| `src/world3d/VaultDoor.tsx`, `src/world3d/props/vaultProps.ts` | The door, the vault chest and the way out |
| `src/features/admin/ExpeditionReview.tsx` | `/admin` clue review and publishing |
| `tests/rls/expedition.test.ts`, `tests/sql/expedition-ok.sql`, `tests/e2e/expedition.spec.ts` | Server, SQL and browser tests |

---

### Task 1: The schema, the clue file and its generator

**Files:**
- Create: `supabase/migrations/20261207110000_expedition.sql`
- Create: `content/expeditions/lost-treasure.json`
- Create: `scripts/gen-expedition.mjs`; Modify: `package.json` (`"gen:expedition": "node scripts/gen-expedition.mjs"`)
- Generated: `supabase/migrations/<one second after the latest>_expedition_content.sql` (by the script, the way
  `gen-island-items.mjs` names its file)
- Test: `src/features/expedition/clues.test.ts`, `tests/sql/expedition-ok.sql`

**Interfaces:**
- Produces:
  - **The tables** (RLS on; all privileges revoked from `public, anon, authenticated`):
    - `expeditions (id text pk check ^[a-z0-9_]{1,40}$, name_en, name_ms text ≤80, description_en, description_ms text ≤240)`;
    - `expedition_clues (expedition → expeditions on delete cascade, idx int 1..5, place text, x int, y int, landmark_kind text in ('prop','npc'), landmark text, subject_id text, objective text, source text, licence text, solution text, versions jsonb, status text default 'review' in ('review','published'), reviewed_by uuid, reviewed_at timestamptz, pk (expedition, idx))`;
    - `expedition_finds (event_id → events on delete cascade, user_id → auth.users on delete cascade, idx int 1..5, found_at timestamptz default now(), pk (event_id, user_id, idx))`;
    - `expedition_players (event_id, user_id, wrong int default 0, last_dig_at timestamptz, dig_days date[] default '{}', pk (event_id, user_id))`.
  - **Changes to `events`:**
    - `events.kind` may be `'expedition'`;
    - new `events.expedition text references expeditions (id)`, with `check ((kind = 'expedition') = (expedition is not null))`.
  - `shop_items.reward_only boolean not null default false`, and the row `explorer_hat` (accessory, rare, price 1,
    `reward_only` true).
  - `achievements` row `('treasure_seeker', 'exploration', 1, <next sort>)`. `achievement_progress` counts
    `event_rewards` rows of expedition events.
  - `event_eligible(p_user uuid, e events)` accepts `e.kind in ('challenge', 'expedition')`.
  - The content file shape (the generator and every test read it):
    ```json
    { "_meta": { "author": "Eduventure (original clues)", "license": "CC BY 4.0", "note": "Contains answer spots: never imported by src/ app code." },
      "id": "lost_treasure",
      "name": { "en": "Lost Treasure Expedition", "ms": "Ekspedisi Harta Karun yang Hilang" },
      "description": { "en": "…", "ms": "…" },
      "event": { "id": "lost_treasure_2026", "starts": "2026-12-21T00:00", "ends": "2027-01-04T00:00" },
      "clues": [ { "idx": 1, "place": "greenhaven", "spot": { "x": 0, "y": 0 }, "landmark": { "kind": "prop", "id": "well" },
                   "subject": "science", "objective": "…", "source": "…", "licence": "CC BY 4.0", "solution": "…",
                   "versions": { "under13": { "en": "…", "ms": "…", "hint_en": "…", "hint_ms": "…" }, "teen": { … }, "adult": { … } } } ] }
    ```
    `event.starts` and `event.ends` are Malaysia time and the end is exclusive. The owner changes them in `/admin`.

- [ ] **Step 1: Write the failing unit test `src/features/expedition/clues.test.ts`**

  It reads the JSON with `readFileSync`, and the maps with `parseMap(await PLACES[id].load!())` and `reachable` from
  `src/game/reach.testutil.ts`.

```ts
const ORDER = ['greenhaven', 'science_island', 'mathematics_mountains', 'technology_city', 'language_kingdom']
const LANDMARKS = [['prop', 'well'], ['npc', 'scientist'], ['prop', 'abacus_gate'], ['prop', 'robot_statue'], ['prop', 'language_hall']]
it('has five clues, one per island, in order', () => {
  expect(clues.map((c) => c.idx)).toEqual([1, 2, 3, 4, 5])
  expect(clues.map((c) => c.place)).toEqual(ORDER)
  expect(clues.map((c) => [c.landmark.kind, c.landmark.id])).toEqual(LANDMARKS)
})
it('every spot is walkable, reachable from the jetty and within 2 tiles of its one landmark', async () => {
  for (const c of clues) {
    const map = parseMap(await PLACES[c.place].load!())
    expect(map.blocked(c.spot.x, c.spot.y), `${c.place} spot blocked`).toBe(false)
    expect(reachable(map, map.arrival).has(`${c.spot.x},${c.spot.y}`), `${c.place} spot unreachable`).toBe(true)
    const marks = c.landmark.kind === 'npc' ? map.npcs.filter((n) => n.id === c.landmark.id) : map.props.filter((p) => p.kind === c.landmark.id)
    expect(marks, `${c.place} has exactly one ${c.landmark.id}`).toHaveLength(1)
    expect(Math.max(Math.abs(marks[0].x - c.spot.x), Math.abs(marks[0].y - c.spot.y))).toBeLessThanOrEqual(2)
  }
})
it('every version has its text and hint in English and Malay', () => {
  for (const c of clues) for (const band of ['under13', 'teen', 'adult']) for (const k of ['en', 'ms', 'hint_en', 'hint_ms'])
    expect(c.versions[band][k]?.trim(), `clue ${c.idx} ${band} ${k}`).toBeTruthy()
})
it('every clue names its subject, objective, source, licence and solution', () => {
  for (const c of clues) for (const k of ['subject', 'objective', 'source', 'licence', 'solution']) expect(c[k]?.trim(), `clue ${c.idx} ${k}`).toBeTruthy()
})
it('the app never imports the clue file', () => {
  // every src/**/*.ts(x) that isn't a test: no "content/expeditions"
})
```

- [ ] **Step 2: Run it and watch it fail**

  Run: `npx vitest run src/features/expedition/clues.test.ts`. Expected: FAIL (the file
  `content/expeditions/lost-treasure.json` doesn't exist).

- [ ] **Step 3: Write `content/expeditions/lost-treasure.json`**

  Write five clues with the landmarks above. Pick each spot on the map, within 2 tiles of the landmark and walkable.
  Every clue has three versions (under 13, KSSR primary level; 13 to 17, KSSM; 18 and over, harder), all pointing at
  the same spot. Each version has an English and Malay text and hint.
  - Subjects: science (the well), science (the scientist), mathematics (the abacus gate), technology (the robot statue),
    languages (the Language Hall).
  - `source`: "Eduventure (original clue)", and the curriculum it draws on (for example "KSSR Sains Tahun 4
    (reference)").
  - `licence`: "CC BY 4.0".
  - `solution`: one or two sentences on why the words lead to that spot.
  - The spec has the worked example for the abacus gate. Use it as is.

- [ ] **Step 4: Run the unit test.** Expected: PASS (5 tests).

- [ ] **Step 5: Write the failing SQL check `tests/sql/expedition-ok.sql`**

  It follows `tests/sql/events-ok.sql`: a `do $$` block that collects `v_fails` and ends with
  `raise exception 'expedition-ok: ok=% fails=% (rolled back)'`. It checks:
  - `authenticated` has no SELECT on the four new tables;
  - `explorer_hat` is `reward_only`;
  - as a test player, `buy_item('explorer_hat')` fails with 'This item is a reward';
  - `lost_treasure` has 5 clues, all `review`;
  - the event `lost_treasure_2026` is kind `expedition` with `published_at` null;
  - `event_eligible` is true for a test player on a published, live, test-only expedition inserted in the block.

  Run: `npx supabase db query --remote --yes -f tests/sql/expedition-ok.sql`. Expected: an error before the end (the
  new tables don't exist).

- [ ] **Step 6: Write the schema migration and the generator**

  - **The migration:**
    - `buy_item` is re-created from `supabase/migrations/20261120100002_festival_stall.sql` with one more refusal
      after the festival check: `'This item is a reward'` (errcode 22023);
    - `achievement_progress` is re-created from `20261129210000_treasure.sql` with
      `union all select 'treasure_seeker', (select count(*) from public.event_rewards r join public.events e on e.id = r.event_id where r.user_id = p_user and e.kind = 'expedition')::int`;
    - `event_eligible` is re-created from `20261207100200_event_play.sql` with the kind change only.
  - **`gen-expedition.mjs`:**
    - it validates the shape (5 clues, the fields above, ids) and throws on any problem;
    - it writes an upsert of `expeditions` and of `expedition_clues`. On conflict, a clue whose place, spot,
      landmark, versions, objective, source, licence or solution changed goes back to `status = 'review'`, with
      `reviewed_by` and `reviewed_at` cleared. An unchanged one keeps its status;
    - it writes the draft event:
      `insert into public.events (id, kind, expedition, name_en, name_ms, description_en, description_ms, starts_at, ends_at, age_bands, min_level) values (…) on conflict (id) do nothing`,
      with the times as `+08:00` and all three age groups.

  Run `npm run gen:expedition`, then `npx supabase db push --remote --yes`.

- [ ] **Step 7: Run the checks.**
  - `npx supabase db query --remote --yes -f tests/sql/expedition-ok.sql`. Expected: `expedition-ok: ok=t fails={}`.
  - `-f tests/sql/security-ok.sql`. Expected: `problems: 0`.
  - `npx vitest run src/features/expedition/`. Expected: PASS.
  - `npx vitest run --config vitest.rls.config.ts tests/rls/shop.test.ts`. Expected: PASS. If it compares the
    catalogue with `shop_items`, it fails until Task 4: then record a ruling and move that run to Task 4.

- [ ] **Step 8: Commit.**
  `git add supabase/migrations content/expeditions scripts/gen-expedition.mjs package.json src/features/expedition tests/sql/expedition-ok.sql`,
  with the message "feat(expedition): tables, the clue file and its generator".

---

### Task 2: Admin: making, scheduling and ending an expedition, and reviewing its clues

**Files:**
- Create: `supabase/migrations/20261207110100_expedition_admin.sql`
- Create: `tests/rls/expedition.test.ts` (one admin from `.env.test.local`, and guests through the `guest()` helper
  as in `tests/rls/events.test.ts`)
- Modify: `tests/sql/expedition-ok.sql`

**Interfaces:**
- Consumes: Task 1's tables and content.
- Produces:
  - **`admin_save_event(p jsonb)`**, re-created from `20261207100300_event_goal_cap.sql`.
    - Reward items are refused when `reward_only` ("That item can't be a reward").
    - An expedition branch, for `p ->> 'kind' = 'expedition'` or an existing expedition row:
      - **new:** needs `p ->> 'expedition'` in `expeditions` ("Unknown expedition"). It copies the four names from
        the expedition, and takes `starts_at`, `ends_at`, `min_level`, `max_level`, `age_bands` and `test_only`;
      - **existing:** only those fields change. Live: only `ends_at` ("A live expedition's start and who can take
        part can't change"). Ended: "An event that has ended can't change";
      - it writes `event.created` / `event.edited` to `audit_logs`, as for challenges.
  - **`admin_schedule_event(p_id text)`**, re-created from `20261207100100_event_admin.sql`. For an expedition that
    isn't `test_only`:
    - "Every clue must be published first" unless all its clues are `published`;
    - "Another expedition is on then" if a published, non-test expedition overlaps its dates.
  - **`admin_end_event(p_id text)`** also ends expeditions.
  - **`admin_event_json(text)`** includes `'expedition', e.expedition`.
  - **`admin_expedition_clues(p_expedition text) returns jsonb`:** `has_role(array['admin','educator'])`. It returns
    an array of every clue column, ordered by `idx`.
  - **`admin_publish_clue(p_expedition text, p_idx int) returns void`:** `has_role(array['admin'])`. It sets
    `status = 'published'`, `reviewed_by = auth.uid()` and `reviewed_at = now()`, and logs `expedition.clue_published`
    (target `p_expedition`, data `{idx}`).
  - Every admin function raises 42501 'Admins only' otherwise. Grants: authenticated; revoked from public and anon.

- [ ] **Step 1: Write the failing server tests** in `tests/rls/expedition.test.ts`, in `describe('expedition admin')`.
  - **"only admins manage expeditions and read clues":** a guest calling `admin_expedition_clues('lost_treasure')`
    or `admin_publish_clue('lost_treasure', 1)` gets an error matching /Admins only/.
  - **"a test expedition is made, scheduled and ended from /admin":** the admin saves
    `{ id: 'test_exp_<time36>', kind: 'expedition', expedition: 'lost_treasure', test_only: true, starts_at: now − 1 min, ends_at: now + 1 day }`,
    schedules it, then ends it. `admin_events()` shows statuses draft, then live, then ended, and the row's name is
    'Lost Treasure Expedition'.
  - **"an expedition's edits are limited":**
    - a name sent with it is ignored (the name stays the expedition's);
    - once live, changing `starts_at` fails with /start and who can take part/, and changing `ends_at` works;
    - "Unknown expedition" for `expedition: 'nope'`.
  - **"a reward-only item can't be a challenge's reward":** a challenge with `reward_item: 'explorer_hat'` fails with
    /can't be a reward/.
  - **"the clues are listed for the admin":** `admin_expedition_clues('lost_treasure')` has 5 entries with `x`, `y`,
    `versions` and `status`.

- [ ] **Step 2: Run and watch them fail.**
  `npx vitest run --config vitest.rls.config.ts tests/rls/expedition.test.ts`. Expected: FAIL (the functions are
  missing, or kind 'expedition' is refused).

- [ ] **Step 3: Add to `expedition-ok.sql`** the checks that can't run from a client without touching real data.
  They run inside the rolled-back block, as the admin, through `set_config('request.jwt.claims', …)`:
  - a non-test expedition event over the next week: scheduling fails with "Every clue must be published first"
    while one clue is `review`;
  - with all five set `published`, it schedules;
  - a second non-test expedition overlapping it fails with "Another expedition is on then";
  - `admin_publish_clue` sets `reviewed_at`.

  Run it. Expected: an error before the end.

- [ ] **Step 4: Write `20261207110100_expedition_admin.sql`** (the functions above), and push.

- [ ] **Step 5: Run both.** Expected: the server tests PASS, `expedition-ok: ok=t fails={}`, and
  `tests/sql/events-ok.sql` still `ok=t`. Also run `tests/rls/events.test.ts`. Expected: PASS (challenges
  unchanged).

- [ ] **Step 6: Commit:** "feat(expedition): /admin can make, schedule and end an expedition, and publish its clues".

---

### Task 3: Play: the clue, digging, the vault, the hub and the report

**Files:**
- Create: `supabase/migrations/20261207110200_expedition_play.sql`
- Modify: `tests/rls/expedition.test.ts`, `tests/sql/expedition-ok.sql`

**Interfaces:**
- Consumes: Task 2's `admin_save_event`, `admin_schedule_event` and `admin_end_event` (the tests make a live,
  test-only expedition through them).
- Produces:
  - **`my_expedition(p_lang text default 'en') returns jsonb`:**
    - `null`, or
      `{ id, name, ends_at, preview, found: int[], total: 5, clue: { idx, place, text, hint } | null, complete, vault_opened, can_open_vault }`;
    - the expedition shown is the one live (or previewed) for which the caller is eligible or has finds;
    - or one ended at most 7 days ago, with all five found and the vault not opened;
    - preview first, then `test_only`, then the earliest start;
    - `text` and `hint` come from the caller's band (`age_band_for`, with unknown as `under13`): `ms` for
      `p_lang = 'ms'`, English otherwise;
    - `hint` is null until the player's `wrong >= 3`;
    - `clue` is null when complete;
    - it never contains a spot, `x` or `y`.
  - **`dig(p_event text, p_place text, p_x int, p_y int) returns jsonb`:** `{ found: boolean, found_count: int, complete: boolean }`.
    - It locks the player's `expedition_players` row (`for update`, inserting it first if missing).
    - Errors:
      - 'Not signed in' (42501);
      - "This expedition isn't on" (not live or previewed, or not eligible);
      - 'All fragments found';
      - 'Not on this island' (`p_place` isn't the current clue's place, and nothing is counted);
      - 'Too fast' (`last_dig_at > now() - interval '2 seconds'`).
    - A right dig (Chebyshev ≤ 1 from the current clue's spot) inserts the find and sets `wrong = 0`. A wrong dig adds
      1 to `wrong`.
    - Every dig sets `last_dig_at` and adds the Malaysia date to `dig_days` (distinct).
    - **Review status is not checked:** status gates scheduling, not play.
  - **`open_vault(p_event text) returns jsonb`:** `{ item: 'explorer_hat' | null, achievement: 'treasure_seeker' }`.
    - It takes an advisory lock on the event and user.
    - Errors:
      - 'Not your expedition' (no finds);
      - 'Find all five fragments first';
      - 'Already opened' (an `event_rewards` row exists);
      - 'This expedition is over' (now ≥ the effective end + 7 days).
    - It inserts `event_rewards (event_id, user_id, xp 0, gold 0, item)`, and `player_items` on conflict do nothing.
      `item` is null if the player already owned the hat.
  - **`my_events(p_lang text default 'en')`,** re-created from `20261207100400_event_fixes.sql`. Expeditions join the
    lists as `{ id, kind: 'expedition', name, description, starts_at, ends_at, status, preview, found: int, total: 5, complete, vault_opened }`:
    - live when eligible or has finds;
    - upcoming when eligible;
    - past when it has at least one find.
  - **`admin_event_report(p_id text)`,** re-created from `20261207100100_event_admin.sql`. For an expedition:
    `{ players, bands: [{ band: 'under13'|'teen'|'adult', started, finished, returned }], history }`.
    - Real players only (not `test`).
    - `started` = 1 find or more; `finished` = vault opened; `returned` = `cardinality(dig_days) >= 2`.
  - Grants: `my_expedition`, `dig` and `open_vault` to authenticated; revoked from public and anon.

- [ ] **Step 1: Write the failing server tests** in `describe('expedition play')`.
  - `beforeAll`: the admin makes and schedules a live test-only expedition (Task 2), and three guests:
    - `child`, no birth year;
    - `teen`, `guest(2011)`;
    - `adult`, `guest(2000)`.

    Spots come from `content/expeditions/lost-treasure.json`.
  - **"a wrong dig finds nothing; the hint comes after three; a right dig gives the fragment":** the adult digs 3
    times 3 tiles from clue 1's spot (waiting 2.1 s between digs). Each gives `found: false`, and `hint` is null after
    2 and set after 3. Then the spot gives `found: true, found_count: 1`, and `my_expedition().clue.idx === 2`.
  - **"off the clue's island, out of order and too fast are refused":** digging on `science_island` while on clue 1
    fails with /Not on this island/. Clue 3's spot while on clue 1 gives `found: false`. Two digs in a row: the second
    fails with /Too fast/.
  - **"a double tap finds one fragment":** two `dig` calls at the right spot through `Promise.all`. Exactly one is
    found (the other fails with /Too fast/), and `found` has one entry for that clue.
  - **"the spots are never sent":** `JSON.stringify(await my_expedition())` doesn't match `/"(x|y|spot)"/`.
  - **"the clue matches the age group and the language":**
    - child (no birth year), English: `clue.text` equals the file's `under13.en` for the current clue;
    - teen: `teen.en`;
    - adult, `my_expedition('ms')`: `adult.ms`;
    - adult, `my_expedition('ja')`: `adult.en`.
  - **"the vault needs all five fragments and pays once":**
    - `open_vault` before 5 fails with /all five/;
    - after the adult digs all five: `{ item: 'explorer_hat' }`;
    - again: /Already opened/;
    - `my_events().live` has the expedition with `found: 5, vault_opened: true`.
  - **"who can't take part can't dig":** an adults-only test expedition. The child's dig fails with /isn't on/, and
    `my_expedition` doesn't show it.
  - `afterAll`: the admin ends both test expeditions.

- [ ] **Step 2: Run and watch them fail.** Expected: FAIL (`my_expedition` doesn't exist).

- [ ] **Step 3: Add to `expedition-ok.sql`.**
  - **The report:** a real non-test user from `auth.users`, with finds on one test expedition (made in the block, not
    `test_only`), `dig_days` of two dates and an `event_rewards` row. `admin_event_report` then gives that user's band
    `started 1, finished 1, returned 1`.
  - **The window:** with the event ended 8 days ago and five finds, `open_vault` gives 'This expedition is over'.
    Ended 2 days ago, it pays. `dig` after the end gives "This expedition isn't on".
  - **A birthday (Review Focus 4):** a test player with 2 finds whose `profiles.birth_year` changes from 2000 to
    2011. They keep `found` = {1,2}, and `clue.text` is clue 3's `teen` text.
  - **A clue fixed while live (Review Focus 2):** with clue 3 set back to `review` on a live expedition,
    `my_expedition` still returns its text, and `dig` at its spot still finds it.

  Run it. Expected: an error before the end.

- [ ] **Step 4: Write `20261207110200_expedition_play.sql`,** and push.

- [ ] **Step 5: Run everything.**
  - The expedition server tests, `expedition-ok.sql` and `events-ok.sql`: all pass or `ok=t`.
  - `tests/rls/events.test.ts` and `tests/rls/festivals.test.ts`: PASS.
  - `security-ok.sql`: `problems: 0`.

- [ ] **Step 6: Commit:** "feat(expedition): clues, digging and the vault on the server".

---

### Task 4: The rewards in the app: the hat, the exhibit and the achievement

**Files:**
- Modify: `src/features/shop/catalogue.ts`:
  - add `{ id: 'explorer_hat', slot: 'accessory', rarity: 'rare', price: 1, reward: true }`;
  - `HERO_ITEMS` excludes `'reward' in i`.
- Modify: `src/features/shop/PetCorner.tsx` (`PET_ITEMS`) and `src/features/admin/EventsAdmin.tsx` (`REWARD_ITEMS`):
  both exclude `'reward' in i`.
- Modify: `src/world3d/hero/parts.ts`: `case 'explorer_hat'`, a pith helmet in khaki with a dark band, built like
  `holiday_sunhat`.
- Modify: `content/island-items.json`: add
  `{ "id": "treasure_map", "category": "museum", "cost": {}, "level": 1, "w": 1, "h": 1, "blocks": true, "achievement": "treasure_seeker" }`,
  then run `npm run gen:island`. It writes a migration; push it.
- Modify: `src/world3d/props/islandProps.ts`: a `treasure_map` model (an unrolled map on a stand).
- Modify: `src/features/journal/achievements.ts`: `{ id: 'treasure_seeker', category: 'exploration', goal: 1 }`.
- Modify: the 7 locales:
  - `character.opt.explorer_hat`;
  - `island.item.treasure_map`;
  - `achievements.treasure_seeker.{name, how}`. English: "Treasure Seeker" and "Open the vault of a treasure
    expedition."
- Test: the existing model and locale tests, plus one new catalogue test.

**Interfaces:**
- Consumes: Task 1's `explorer_hat` row, the `treasure_seeker` achievement and `reward_only`.
- Produces: the `explorer_hat` appearance value, which Task 6's reward card wears through `saveCharacter`.

- [ ] **Step 1: Write the failing test** (in the shop catalogue's test file, or a new
  `src/features/shop/catalogue.test.ts`):

```ts
it('the explorer hat is a reward, never sold', () => {
  expect(CATALOGUE.find((i) => i.id === 'explorer_hat')).toMatchObject({ slot: 'accessory', reward: true })
  expect(HERO_ITEMS.map((i) => i.id)).not.toContain('explorer_hat')
})
```

- [ ] **Step 2: Run it and watch it fail:** `npx vitest run src/features/shop`.

- [ ] **Step 3: Add the hat, the exhibit and the achievement** as listed in Files.

- [ ] **Step 4: Run the checks.**
  - `npx vitest run src/features/shop src/features/island src/features/journal src/world3d src/i18n`. Expected:
    PASS. The model and locale tests cover the new ids, so a missing model or name fails here.
  - `npx vitest run --config vitest.rls.config.ts tests/rls/shop.test.ts tests/rls/island.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit:** "feat(expedition): the Explorer's hat, the Treasure Map exhibit and Treasure Seeker".

---

### Task 5: The Event Hub entry, the Map panel and Dig

**Files:**
- Create: `src/features/expedition/expeditionApi.ts`, `ExpeditionPanel.tsx`, `DigButton.tsx`, and their tests
  `ExpeditionPanel.test.tsx` and `DigButton.test.tsx`
- Modify:
  - `src/features/events/eventsApi.ts`: `GameEvent.kind` adds `'expedition'`, with `found?: number`,
    `total?: number` and `vault_opened?: boolean`;
  - `src/features/events/EventHub.tsx`, `EventHub.test.tsx`;
  - `src/game/store.ts`: `expedition: boolean`, whether the Map panel is open;
  - `src/features/world/WorldPage.tsx`: the HUD button and the two components;
  - the 7 locales: `expedition.*`.

**Interfaces:**
- Consumes: Task 3's `my_expedition`, `dig` and `my_events` shapes.
- Produces:

```ts
export type ExpeditionClue = { idx: number; place: PlaceId; text: string; hint: string | null }
export type Expedition = { id: string; name: string; ends_at: string; preview: boolean; found: number[]; total: number; clue: ExpeditionClue | null; complete: boolean; vault_opened: boolean; can_open_vault: boolean }
export const expeditionKey = (uid?: string) => ['expedition', uid]
export async function myExpedition(lang: string): Promise<Expedition | null> // rpc('my_expedition', { p_lang })
export async function digHere(event: string, place: PlaceId, x: number, y: number): Promise<{ found: boolean; found_count: number; complete: boolean }>
export async function openVault(event: string): Promise<{ item: string | null; achievement: string }>
export function useExpedition(uid?: string) // useQuery, key [...expeditionKey(uid), i18n.language]
```

- **The English copy** (the other six locales translated; Malay reviewed like the rest):
  - `expedition.open` "Expedition";
  - `expedition.title` "Map";
  - `expedition.fragments` "Fragments {{found}} / {{total}}";
  - `expedition.clue` "Clue {{n}} · {{island}}";
  - `expedition.hint` "Hint";
  - `expedition.dig` "Dig";
  - `expedition.nothing` "Nothing here.";
  - `expedition.found` "You found map fragment {{n}}!";
  - `expedition.complete` "All five fragments! A door has appeared on Greenhaven.";
  - `expedition.tooFast` "Wait a moment before digging again.";
  - `expedition.continue` "Continue";
  - `expedition.pastFragments` "{{found}} of {{total}} fragments";
  - `expedition.failed` "Couldn't dig. Try again.".

- [ ] **Step 1: Write the failing tests.**
  - **`ExpeditionPanel.test.tsx`** (mocked `supabase.rpc`, as in `EventHub.test.tsx`):
    - "shows the fragments and the current clue": `found: [1,2]` shows "Fragments 2 / 5", and
      `clue: { idx: 3, place: 'mathematics_mountains', text: 'Find the gate', hint: null }` shows "Clue 3", the island
      name and 'Find the gate', and no "Hint";
    - "shows the hint once the server gives it";
    - "when complete, says where the door is": `complete: true, clue: null` shows `expedition.complete`;
    - "asks for the player's language": the rpc is called with `('my_expedition', { p_lang: 'ms' })` when i18n is
      `ms`.
  - **`DigButton.test.tsx`:**
    - "shows only on the current clue's island": with place `greenhaven` and the clue on `science_island`, there's no
      Dig button; with place `science_island`, there is;
    - "sends the player's tile and shows the result": with the game state's player at `{ x: 10.4, y: 7.6 }`, Dig
      calls `('dig', { p_event, p_place: 'science_island', p_x: 10, p_y: 8 })`. `{ found: true, found_count: 2 }`
      shows "You found map fragment 2!", and `{ found: false }` shows "Nothing here.";
    - "a Too fast error says wait".
  - **`EventHub.test.tsx`,** "shows an expedition with its fragments and Continue": a live
    `{ kind: 'expedition', name: 'Lost Treasure Expedition', found: 2, total: 5 }` shows "Fragments 2 / 5" and a
    Continue link to `/world`. A past one with `found: 3` shows "3 of 5 fragments".

- [ ] **Step 2: Run and watch them fail:** `npx vitest run src/features/expedition src/features/events`.

- [ ] **Step 3: Implement.**
  - **The HUD:** an "Expedition" button (lucide `Map` icon, `aria-label` "Expedition") goes in the HUD's top-left
    column, under `FestivalChip`, while `useExpedition` returns one. It opens the panel.
  - **The panel:** uses the `Modal` component, and must fit 640 × 300 (`short:` sizes).
  - **Dig:** a fixed HUD button near `InteractButton`.
  - **After a dig:** invalidate `expeditionKey(uid)` and `eventsKey(uid)`.
  - **Player position:** the tile is `Math.round` of the game state's player position (`useGame.getState()`).

- [ ] **Step 4: Run the tests.** Expected: PASS. Then `npx tsc -b`: no errors.

- [ ] **Step 5: Commit:** "feat(expedition): the Map panel, Dig and the Event Hub entry".

---

### Task 6: The door and the vault

**Files:**
- Create:
  - `src/game/maps/treasure_vault.ts`, about 12 × 12: `stone` floor, the walls blocked (`rock` or `pillar`), four
    `camp_lantern`s, a `vault_chest` cell (blocks), a `vault_exit` cell (blocks) on the south wall, and an `arrival`
    cell in front of the exit;
  - `src/features/expedition/door.ts`;
  - `src/features/expedition/VaultPanel.tsx`;
  - `src/features/expedition/useVaultGuard.ts`;
  - `src/world3d/VaultDoor.tsx`;
  - `src/world3d/props/vaultProps.ts` (the chest and the way out);
  - tests `door.test.ts`, `VaultPanel.test.tsx`, `useVaultGuard.test.tsx`.
- Modify:
  - `src/game/places.ts`: `PlaceId` adds `'treasure_vault'`, `PLACES` gets an optional `hidden` flag and
    `treasure_vault: { built: true, private: true, hidden: true, load }`;
  - `src/features/world/JettyPanel.tsx`: skip `hidden` places;
  - `src/game/map.ts`: `PropKind` adds `'vault_chest' | 'vault_exit'`;
  - `src/game/store.ts`: `Prompt` adds `{ kind: 'vault_door' } | { kind: 'vault_chest' } | { kind: 'vault_exit' }`,
    and the state adds `vault: 'chest' | null`;
  - `src/game/sim.ts`: a `vaultDoor = false` field. `prompt()` returns `vault_door` within `INTERACT_RANGE` of
    `VAULT_DOOR` when `vaultDoor` is set on Greenhaven, and `vault_chest` / `vault_exit` near those props;
  - `src/world3d/World3D.tsx`: draws `VaultDoor`, and handles the three prompts in `interact()`;
  - `src/features/world/GameCanvas.tsx` or `WorldPage.tsx`: sets `sim.vaultDoor` from `useExpedition`, and mounts
    `VaultPanel` and `useVaultGuard`;
  - `src/world3d/themes.test.ts` and `src/game/places.test.ts`: lists updated;
  - the 7 locales:
    - `prompt.vaultDoor` "Enter the vault";
    - `prompt.vaultChest` "Open the treasure";
    - `prompt.vaultExit` "Back to Greenhaven";
    - `expedition.reward` "You found the Lost Treasure!";
    - `expedition.hat` "Explorer's hat";
    - `expedition.wear` "Wear it";
    - `expedition.exhibit` "The Treasure Map is ready for your museum on My island.";
    - `expedition.opened` "You've already opened this treasure.".

**Interfaces:**
- Consumes: Task 5's `useExpedition` and `openVault`, and Task 4's `explorer_hat` value.
- Produces: `VAULT_DOOR: { place: 'greenhaven'; x: number; y: number }`, a blocked tile on Greenhaven's
  `Lereng Batu` hillside, and `DOOR_FRONT: Point`, the walkable tile in front of it.
- **Moving through the door:**
  - entering: `setPlace('treasure_vault')`, with a 400 ms fade, or none under reduced motion;
  - leaving: `setPlace('greenhaven')` and then `usePlace.setState({ arriving: false, resumeAt: DOOR_FRONT })`.
- **The guard:** `useVaultGuard(place: PlaceId, expedition: Expedition | null | undefined, loaded: boolean)` calls
  `setPlace('greenhaven')` when `loaded && place === 'treasure_vault' && !expedition?.complete`.

- [ ] **Step 1: Write the failing tests.**
  - **`door.test.ts`:**
    - "the door is in Greenhaven's hillside, reachable": on Greenhaven, `VAULT_DOOR` is blocked, and `DOOR_FRONT`
      is walkable, reachable from the arrival, and within `INTERACT_RANGE` of the door's centre;
    - "the vault": its chest and exit are reachable from its arrival, and it is private and not on the jetty list
      (`JettyPanel` doesn't list `treasure_vault`).
  - **`sim.test.ts` additions:**
    - "the door is offered only to a player with all five fragments": on Greenhaven at `DOOR_FRONT`, there's no
      `vault_door` prompt with `vaultDoor` false, and there is one with it true;
    - "the vault offers the treasure and the way out".
  - **`VaultPanel.test.tsx`:**
    - "opening shows the hat and wears it": `open_vault` returning `{ item: 'explorer_hat' }` shows "You found the
      Lost Treasure!", "Explorer's hat" and "Wear it". "Wear it" saves the appearance with
      `accessory: 'explorer_hat'`;
    - "Already opened says so".
  - **`useVaultGuard.test.tsx` (Review Focus 1):**
    - "a player who can't use the vault is sent to Greenhaven": place `treasure_vault` with an expedition of
      `complete: false`, and with `null`, each calls `setPlace('greenhaven')`;
    - with `complete: true` it doesn't;
    - with `loaded: false` it waits.

- [ ] **Step 2: Run and watch them fail:** `npx vitest run src/features/expedition src/game`.

- [ ] **Step 3: Implement** the map, the place, the prompts, the 3D door and props, the panel and the guard.
  - The door and props use the code-built style of `src/world3d/props/codeProps.ts`.
  - The vault has no monsters, harvest nodes, camp, festival decorations or multiplayer room: `private` already
    turns those off.

- [ ] **Step 4: Run the checks.**
  - `npx vitest run src/features/expedition src/game src/world3d src/features/world src/i18n`. Expected: PASS.
  - `npx tsc -b`. Expected: no errors.

- [ ] **Step 5: Commit:** "feat(expedition): the door on Greenhaven and the treasure vault".

---

### Task 7: `/admin`: the expedition in the events list, and clue review

**Files:**
- Modify: `src/features/admin/eventForm.ts`:
  - `AdminEvent.kind` and `EventDraft.kind` add `'expedition'`, and `AdminEvent` gets `expedition: string | null`;
  - `checkDraft` checks only the dates, levels and age groups for an expedition;
  - `toPayload` sends `{ id, starts_at, ends_at, min_level, max_level, age_bands }` for one.
- Modify: `src/features/admin/EventsAdmin.tsx`:
  - a row label "Expedition: <name>";
  - the form for an expedition shows dates, levels and age groups only;
  - Report shows a table of age group, started, finished and came back.
- Create: `src/features/admin/ExpeditionReview.tsx` (`section aria-label="Expedition clues"`) and
  `ExpeditionReview.test.tsx`. Modify `src/features/admin/AdminPage.tsx` to mount it after `<EventsAdmin />`.
- Test: `eventForm.test.ts`, `EventsAdmin.test.tsx`, `ExpeditionReview.test.tsx`.

**Interfaces:**
- Consumes: Task 2's `admin_event_json` (`expedition`), `admin_expedition_clues` and `admin_publish_clue`, and
  Task 3's report shape.

- [ ] **Step 1: Write the failing tests.**
  - **`eventForm.test.ts`:** "an expedition sends only its dates and who can take part". The expedition
    `toPayload(draftOf(expedition))` has exactly the keys `id`, `starts_at`, `ends_at`, `min_level`, `max_level` and
    `age_bands`.
  - **`EventsAdmin.test.tsx`:** "an expedition shows its dates, levels and age groups only". The row
    "Expedition: Lost Treasure Expedition", when edited, has "Starts (Malaysia time)" and "Lowest level", and no
    "Name (English)" or "Target".
  - **`ExpeditionReview.test.tsx`:**
    - "lists each clue with its answer": 5 clues show island, landmark, "Spot 12, 30", status "In review", the three
      versions and the solution;
    - "Publish publishes": clicking Publish on clue 1 calls `('admin_publish_clue', { p_expedition: 'lost_treasure', p_idx: 1 })`
      and refetches.

- [ ] **Step 2: Run and watch them fail:** `npx vitest run src/features/admin`.

- [ ] **Step 3: Implement.** `/admin` stays English. The review section mirrors `LessonReview.tsx`'s layout.

- [ ] **Step 4: Run the checks.** `npx vitest run src/features/admin` and `npx tsc -b`. Expected: PASS, no errors.

- [ ] **Step 5: Commit:** "feat(expedition): /admin lists, reviews and reports the expedition".

---

### Task 8: The browser test, layouts, docs and the full check

**Files:**
- Create: `tests/e2e/expedition.spec.ts`
- Modify: `playwright.config.ts` (the online `testMatch` adds `'expedition.spec.ts'`), `tests/e2e/a11y.spec.ts`
- Modify: `tests/e2e/helpers.ts`. If `phone-fit.spec.ts`'s fit check isn't exported there, move it into
  `helpers.ts` as `expectFits(page)`.
- Docs:
  - `docs/EVENT_SYSTEM.md`: an "Expeditions" section (making clues, `npm run gen:expedition`, review and publish,
    scheduling, the report);
  - `docs/decisions.md` #94;
  - `docs/TECHNICAL_ARCHITECTURE.md`;
  - `docs/IMPROVEMENT_ROADMAP.md` (Phase 5 status);
  - `docs/PRODUCT_AUDIT.md` (the E4 row);
  - `docs/CHANGELOG.md`;
  - `CLAUDE.md`: a line for `gen:expedition` next to `gen:questions`;
  - `docs/TRACKER.md`;
  - `docs/TESTING_REPORT.md`.

- [ ] **Step 1: Write `tests/e2e/expedition.spec.ts`.**
  - **Setup:** it reads `.env.local` and `.env.test.local` like `events.spec.ts`. In `beforeAll` a Node Supabase
    client signs in as the admin and makes and schedules a test-only expedition that is live now. `afterAll` ends it.
  - **"a player of each age group finishes the expedition"** runs three times, for years `'2016'`, `'2011'` and
    `'2000'`, via `newPlayer(page, { year })`. For each clue in `content/expeditions/lost-treasure.json`:
    1. set `window.__place` to `{ place: clue.place, resumeAt: clue.spot, arriving: false }` and enter the world;
    2. open "Expedition", expect the band's English text, and close the panel;
    3. press Dig and expect "You found map fragment N!".

    After five:
    1. resume at `DOOR_FRONT` on Greenhaven, wait for the `vault_door` prompt, and press `e`;
    2. in the vault, `walkUntil` the chest and press `e`;
    3. expect "You found the Lost Treasure!" and "Explorer's hat".
  - **"the Map panel and the vault fit a phone held sideways":** at 740 × 360, 640 × 300 and 844 × 390, with the
    panel open on an island, and in the vault, `expectFits(page)` holds. These checks cover the spec's "`phone-fit` and
    `landscape`" requirement. They live here because they need a live expedition, which this spec sets up.
  - **`a11y.spec.ts`:** add the Map panel (open) to its pages.

- [ ] **Step 2: Run it and fix until it passes:**
  `npx playwright test tests/e2e/expedition.spec.ts --project=online`. Expected: PASS.

- [ ] **Step 3: Write the docs.** Every result in `TESTING_REPORT.md` and `TRACKER.md` comes from runs in this
  session.

- [ ] **Step 4: Run the full check.**
  - `npm test`, `npm run build`, then `npm run build:pages` and `npm run check:pages`;
  - `npx playwright test --project=offline --project=site`;
  - every `tests/rls` file and every online browser spec, one file at a time, through the runner (add `expedition`
    to its list);
  - `security-ok.sql` (`problems: 0`), plus `events-ok.sql`, `expedition-ok.sql`, `missions-ok.sql` and
    `focus-ok.sql` (`ok=t`).

- [ ] **Step 5: Commit:** "docs: the Lost Treasure Expedition, decision #94, tracker and testing report".

  The expedition stays a **draft**. Publishing its clues and scheduling it are the owner's decisions.
