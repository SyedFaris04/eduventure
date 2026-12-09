# Technical architecture

Written for developers joining the project. It's a map of how EDUVENTURE is put together and where the rules live.
The reasons behind each choice are in [decisions.md](decisions.md), by number.

## The pieces

```
 Players' browsers and the Android app (Capacitor, opens the hosted game)
        │  HTTPS: GitHub Pages serves the game (/eduventure/play/) and the website (/eduventure/)
        │
        ├── Supabase (Tokyo): Postgres + Auth ── every rule about learning, rewards, safety
        │      tables with row-level security · ~200 server functions (security definer) · pg_cron jobs
        │
        └── Cloudflare Worker "eduventure-rooms" (WebSocket, one room per island, 12 visible players)
               positions and emotes only · checks each player's Supabase sign-in · stores nothing
```

| Part | Technology | Where |
|---|---|---|
| Game | React 19, TypeScript 7, Vite, Tailwind 4, zustand (game state), TanStack Query (server data), i18next (7 languages) | `src/` |
| 3D world | React Three Fiber and three.js, with KayKit models | `src/world3d/` |
| Website | A second Vite page that reuses the game's 3D code | `site/` |
| Server | Supabase Postgres (108+ migrations), Supabase Auth (guest, email) | `supabase/migrations/` |
| Room server | Cloudflare Worker with Durable Objects | `server/rooms/` |
| Android | Capacitor shell that loads the hosted game | `android/` |
| Release | GitHub Actions: tests, then the Pages site, then the signed APK | `.github/workflows/release.yml` |

## Where the rules live

- **The server decides everything of value.** XP, gold, items, answers, rewards, missions, ratings, buildings, friends,
  chat and duels change only through server functions. The app asks; the server checks and answers (decision #1).
- **Answer keys** are in tables players can't read. The server marks an answer and only then returns the explanation
  (decision #4).
- **Age rules** (under 13, 13–17, 18 and over) come from the birth year, worked out on the server and never stored
  (decisions #3, #11).
- **The app writes directly to only four tables:** the player's own settings, school details, privacy choices and hero.
  Each is guarded by triggers ([SECURITY_REVIEW.md](SECURITY_REVIEW.md)).
- **Content** (questions, lessons, island items, festivals) is reference data in files. Scripts and tests turn it into
  migrations, and a person must publish each question and lesson in `/admin`.

## One answer, start to finish

1. The player meets a monster. The app calls `start_encounter`, which picks a question near the player's level (Elo,
   decision #33). The server sends the question without its answer.
2. The player answers. The app calls `answer_question` with the answer.
3. The server:
   - marks the answer against the hidden key;
   - updates the player's skill rating and the topic's mastery and memory timer;
   - works out damage, XP and gold (nothing for a question already answered);
   - advances missions, the streak, achievements and the story;
   - returns the result and the explanation.
4. The app shows the result. It never computes a reward itself.

## Learning: levels, suggestions and focus

How it works for players, parents and teachers: [LEARNING_SYSTEM.md](LEARNING_SYSTEM.md).
- **In the app** (decision #89): the six levels (`src/features/learning/mastery.ts`), the paths and their links
  (`skillTree.ts`), and the suggestion (`next.ts`), from the player's own `topic_mastery` rows.
- **On the server:**
  - `my_topics()`: the topics with a question open to the player (internal `topics_for(p_user)`, which uses
    `pick_question`'s filter);
  - `set_focus(subject, topic, reason)` and `my_focus()`, over the `learning_focus` table (players can't read it);
  - `pick_question` reads the focus once per pick (`focus_of`, the newest row) and multiplies that topic's weight by
    4, or by a teacher quest's 4 when both apply, never both (decision #90); `tests/sql/focus-ok.sql` checks a long
    focus history doesn't slow it;
  - `answer_question` returns the answered question's subject and topic, for the battle's end card;
  - `answer_duel` records practice once per question per day in `duel_practice` (decision #91);
  - `child_report` adds `mastery` and `available`, and `class_report` adds each student's `mastery`;
  - `admin_stats` adds `followed` and `returned_weak` per day.

## Missions

Each player's own daily and weekly missions (decision #92):
- `ensure_missions` chooses three regular missions once per period through `pick_missions`: learning, recent and new.
  It reads `recent_activities` and asks `mission_doable`, and takes a per-player lock, so two screens asking at once
  get one set.
- `bump_missions` counts by kind; an island mission counts only on its island (`answer_question`); a friend's island
  counts through `visit_island`.
- `swap_mission` allows one swap a day; `claim_mission` pays once.
- `tests/sql/missions-ok.sql` checks the rules (one per slot, never impossible, swaps).

## Events

Challenges made in `/admin` and the festivals, in one `events` table (decision #93, [EVENT_SYSTEM.md](EVENT_SYSTEM.md)):
- `festivals` is a read-only view of the festival rows (Malaysia days), so `active_festivals` and the festival code read
  it unchanged; the `festival_moved` trigger on `events` moves festival-long missions with a festival's first day.
- `event_status` works out draft, upcoming, live or ended from the server's clock; nothing is stored.
- **Counting:** triggers on `question_attempts`, `encounters`, `harvest_cooldowns`, `lesson_attempts` and
  `story_progress` call `event_count`, which adds one `event_contributions` row per source and goal (the primary key
  refuses repeats) for live challenges the player can take part in (`event_eligible`). Each trigger first checks
  `events_on_for`, so with no live challenge it costs one small lookup.
- **Players:** `my_events` (the Event Hub) and `claim_event_reward` (once, within 7 days of the end; `event_rewards`).
- **Admins:** `admin_save_event`, `admin_schedule_event`, `admin_preview_event`, `admin_end_event`,
  `admin_delete_event`, `admin_events`, `admin_event_report`; each change is written to `audit_logs`.
- `tests/sql/events-ok.sql` checks the festival switch-over, status, duplicates, late eligibility and the claim window.
- **Expeditions** (decision #94): `events.kind = 'expedition'` with `events.expedition` naming a row of `expeditions`.
  `expedition_clues` (content, from `content/expeditions` by `npm run gen:expedition`), `expedition_finds` (fragments)
  and `expedition_players` (last dig, wrong digs, days dug) are closed to players. `my_expedition(p_lang)` gives the
  current clue in the player's age group; `dig` and `open_vault` decide everything on the server. `/admin` uses
  `admin_expedition_clues` and `admin_publish_clue`; `expedition_schedule_check` keeps a real expedition from being
  scheduled before its clues are published or over another one. `tests/sql/expedition-ok.sql` checks these rules.
- **The vault** is a private, hidden place (`treasure_vault` in `src/game/places.ts`): no boat, no room, no camp. The
  door is `VAULT_DOOR` in `src/features/expedition/door.ts`; `WorldSim.vaultDoor` offers it once the player has all five
  fragments, and `useVaultGuard` sends a player who reloads into the vault without them back to Greenhaven.

## Players together

- **Seeing each other:** the room server relays positions and emotes within an island. It checks each player's sign-in
  token with Supabase, and asks Supabase who may be seen (bans, parents' choices, under-13 approval).
- **Friends, chat, duels, the arena and camp boards** are Supabase functions that the app checks on a timer (every
  4–30 seconds). Live updates are the upgrade path once enough players are online (audit item R2).
- **Parties and team boss fights** (decision #95) are Supabase functions too: `my_party` (every 3 seconds in a party)
  records each member's island and room copy and returns the party, its lines, invitations and any team fight;
  `coop_state` (every second in a fight) moves the fight on (the 30-second start, 60-second outs, the 90-second end).
  Fighters reuse `boss_runs` rows, so a qualifying win counts where a solo win does. The room client joins the
  leader's copy when the leader is on the same island.

## Explorer's notebooks

- `content/lore/*.json` → `npm run gen:lore` → `lore_books` and `lore_pages` (in review until the owner publishes in
  `/admin`). `my_lore(p_lang)` counts different right answers per book from `question_attempts`, records newly opened
  pages in `lore_opened` (so each is reported new once) and gives page 3's pet charm; it sends a page's words only when
  it is open and published. `find_lore_book` records a find at a stand (`lore_stand` map props, kept in step with the
  content files by `src/game/lore.test.ts`). A finished book is an achievement, which unlocks its museum keepsake.
  Decision #96.

## Class challenges

- An event with `kind = 'class'` and a `class_id` (decision #97). `event_eligible` lets the class's current members
  take part; a `shared` objective counts the class's contributions together; `event_for_player` adds the class name,
  the player's own count, the helpers' count and `claim_after` (the weekly cap); `claim_event_reward` enforces
  membership and one class reward a week. Teachers use `start_class_challenge`, `end_class_challenge` and
  `class_challenge`.

## The owner's numbers (Phase 9)

- `admin_stats` (admins only) counts real players afresh on each call (decision #85) and, since decision #98, also
  returns `events` (who played, took part and finished per festival, challenge or Lost Treasure in the shown days),
  `days[].level_ups` and `frame_rates`.
- Two daily totals tables, never readable by players and holding no player id: `level_ups` (filled by the
  `topic_mastery_level_up` trigger through `mastery_level`, counting the first time a topic reaches a level, kept
  in `topic_mastery.peak_level`) and `frame_rates` (filled by `note_frame_rate`, with `frame_rate_noted` for its
  limit of 3 readings per player per Malaysia day). `is_real_player` is the shared "real player" check.
- In the app, `src/world3d/frameRate.ts` samples frame times beside Auto quality in the world loop and sends one
  reading per graphics level a visit; a failed send is dropped.

## Scheduled work

- `tidy-friend-messages` (pg_cron, daily at 03:20 Malaysia time) deletes friend messages older than 30 days that
  weren't reported (decision #86).
- `tidy-duel-practice` (pg_cron, daily at 03:25 Malaysia time) deletes duel practice rows older than 2 days
  (decision #91).
- `tidy-party` (pg_cron, daily at 03:30 Malaysia time) deletes party lines and invitations older than a day,
  and moves every party and open team fight on (decision #95).

## Test layers

| Layer | Command | Runs against |
|---|---|---|
| Unit | `npm test` | Nothing outside the computer |
| Server | `npm run test:rls` | The live project, with test accounts marked (decision #84) |
| Browser | `npm run test:e2e` | The dev server plus the live project |
| Published site | `npm run check:pages` | The built site |
| Security | `tests/sql/security-ok.sql` | The live project's catalogue |
