# Parties and the Co-op Boss Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Friends added by code form a party of 2–4, play on the same island copy, and fight an island boss
together: each answers their own questions, every right answer hits the shared boss, each has their own hearts, and
rewards follow each player's own right answers.

**Architecture:** Everything lives in Supabase `security definer` functions and polling, as duels do (decision #78).
A party poll (`my_party`, every 3 s in a party, 5 s otherwise) carries members, places, lines, invitations and the
party's fight; a fight poll (`coop_state`, about 1 s) carries the fight. Each fighter has a `boss_runs` row tied to a
`coop_fights` row, so a qualifying fighter's win is a won boss run and story steps, achievements, trophies and the
museum count it unchanged. Time-based rules (offline, removal, the join window, outs, abandonment) run inside the
polls through internal `*_move_on` helpers. The room server is not changed.

**Tech Stack:**
- React 19, TypeScript 7 (`npx tsc -b`), Tailwind 4 (`short:` variant), TanStack Query, zustand, i18next (7 locales);
- Supabase Postgres (migrations, RLS, `security definer` functions, `pg_cron`);
- vitest (unit; server tests with `vitest.rls.config.ts`) and Playwright (`playwright.multiplayer.config.ts` for two
  devices).

**Spec:** `docs/superpowers/specs/2026-12-08-co-op-party-design.md` (read it first). Related: decisions #42 (room
server), #77 (friends), #78 (duels), #64 (boss phases) in `docs/decisions.md`.

## Global Constraints

- The standing rules in `CLAUDE.md`: rewards only through `security definer` functions; every DB change is a
  migration (never edit an applied one); age rules on the server; every visible button works; no fake players.
- **Who may party:** `friend_reason(user) is null` for every member; every member is friends (`are_friends`) with every
  other member; no `blocked_between` any two members. Ages may mix.
- A party holds 2–4 members; one party per player; an invitation lasts **2 minutes**; **20** invitations a day per
  player; one waiting invitation per pair.
- **Offline** after **30 s** without a party poll; removed from the party after **5 minutes**.
- **Party lines**, exactly these keys: `ready`, `come_to_boss`, `wait_for_me`, `on_my_way`, `good_job`, `thanks`,
  `one_more`, `bye`. Sent and seen only when `chat_level(user) <> 'none'`. One line every **3 s**, **200** a day,
  deleted after **1 day**.
- **Places:** a member's place is stored only while in a party, only for the five room islands (`greenhaven`,
  `science_island`, `mathematics_mountains`, `technology_city`, `language_kingdom`), shown only to that party,
  deleted on leaving.
- **The fight:** the solo boss's 4 rounds and subjects; `pick_boss_question(uid, round, boss)` per fighter; 1.5 s
  before an answer counts; Second Chance and fifty-fifty as solo; **3 hearts** each; a round needs
  `greatest(3, 2 × fighters still in when the round begins)` hits; join window **30 s**; out after **60 s** without a
  fight poll; no result when no fighter has polled for **90 s**.
- **Rewards:** only on a win, only for fighters with **≥ 3** right answers: share `least(1, right / 8.0)`, XP
  `round(150 × share)`, gold `round(80 × share)`, through `boss_rewards` (one per boss per day, shared with solo).
  Nothing for a loss, an abandoned fight or under 3 right. Every answer runs `after_answer` (practice, missions).
- The room server (`server/rooms`) is not changed.
- New words in all 7 locales (en ms es fr ar ja zh); the privacy text in English and Malay (`privacyText.ts`).
- Every new panel fits 740 × 360, 640 × 300 and 844 × 390 with no page scrolling, and passes axe (no serious or
  critical problems).
- Test sign-ins pass `test: true` (decision #84); browser-test guests already do. Guest sign-ins are rate-limited
  (decision #20): a server test file makes at most 4 guests.
- Migrations are pushed with `npx supabase db push --remote --yes` before the server tests that need them. SQL checks
  run with `npx supabase db query --remote --yes -f <file>` (retry on "Transport error") and end with a rolled-back
  `raise exception '<name>: ok=% fails=%'`.
- Commands run from `C:\dev\eduventure` (`cd /c/dev/eduventure` in Bash). Commits end with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **A phone sleeps mid-fight and wakes 2 minutes later.** The fight has gone on (or ended) without them: the app shows
   the result or "You're out of this fight", never a stuck question or an error loop. (Test in Task 5.)
2. **Two right answers land at once on the final hit.** The fight is won once: each qualifying fighter is paid once,
   one `boss_rewards` row each. (Test in Task 4.)
3. **A parent turns a child's chat off, or hides the child, mid-party.** The child's lines stop at once, and a hidden
   child leaves the party at the next poll. (Test in Task 1.)
4. **The leader leaves while a fight is forming or running.** Forming: the fight is cancelled and members' join
   prompts go. Running: the fight goes on for the others. (Test in Task 4.)
5. **A fighter opens a solo boss** (another boss, or a reload into the boss panel). `start_boss` refuses with
   "You're in a team fight" instead of handing the co-op run to the solo panel. (Test in Task 4.)

---

## Files

| File | Responsibility |
|---|---|
| `supabase/migrations/20261208100000_party.sql` | Party tables, invitations, lines, `my_party`, helpers, triggers, tidy job |
| `supabase/migrations/20261208100200_coop.sql` | Fight tables, `boss_runs` columns, the fight functions, solo guards, `my_party` with the fight, the achievement |
| `supabase/migrations/20261208100300_coop_stats.sql` | `admin_stats` with co-op numbers |
| `src/features/party/` | `partyApi.ts`, `partyWhere.ts`, `PartyInvites.tsx`, `PartyBar.tsx`, `PartyPanel.tsx`, tests |
| `src/features/coop/` | `coopApi.ts`, `BossChoice.tsx`, `CoopJoinPrompt.tsx`, `CoopPanel.tsx`, `CoopResume.tsx`, tests |
| `src/features/multiplayer/roomClient.ts`, `useRoom.ts`, `src/world3d/World3D.tsx` | Joining the leader's copy, reporting place and copy |
| `tests/rls/party.test.ts`, `tests/rls/coop.test.ts` | Server tests |
| `tests/sql/party-ok.sql`, `tests/sql/coop-ok.sql` | Time-based rules, rolled back |
| `tests/e2e/coop.spec.ts`, `playwright.multiplayer.config.ts` | The two-device browser test |

---

### Task 1: The party on the server

**Files:**
- Create: `supabase/migrations/20261208100000_party.sql`, `tests/rls/party.test.ts`, `tests/sql/party-ok.sql`

**Interfaces:**
- Consumes: `friend_reason(uuid)`, `are_friends(uuid, uuid)`, `blocked_between(uuid, uuid)`, `chat_level(uuid)`,
  `name_ok(text)`, `profiles.public_id`, `characters (name, appearance)`, `player_blocks (user_id, blocked_public_id)`,
  `friendships (user_a, user_b)` (all from the friends and multiplayer migrations).
- Produces:
  - **Tables** (RLS on, no grants to `anon`/`authenticated`):
    - `parties (id uuid pk default gen_random_uuid(), leader uuid not null references auth.users on delete cascade, created_at timestamptz not null default now())`;
    - `party_members (user_id uuid pk references auth.users on delete cascade, party_id uuid not null references parties on delete cascade, joined_at timestamptz not null default now(), last_seen timestamptz not null default now(), place text, slot int)`;
    - `party_invites (id uuid pk default gen_random_uuid(), party_id uuid references parties on delete set null, from_user uuid not null references auth.users on delete cascade, to_user uuid not null references auth.users on delete cascade, status text not null default 'waiting' check (status in ('waiting','accepted','declined','expired')), created_at timestamptz not null default now())`;
    - `party_lines (id bigint generated always as identity pk, party_id uuid not null references parties on delete cascade, user_id uuid not null references auth.users on delete cascade, line text not null check (line in (<the 8 keys>)), created_at timestamptz not null default now())`.
  - **Internal helpers** (execute revoked from public, anon, authenticated):
    - `party_leave_user(p_user uuid) returns void`: deletes the member; if they led, the earliest `joined_at` member
      leads; a party left with 1 member and no waiting invitation under 2 minutes old is deleted.
    - `party_move_on(p_party uuid) returns void`: marks waiting invitations over 2 minutes old `expired`; removes
      members unseen for 5 minutes and members whose `friend_reason` is not null; for any pair that is not friends or
      is blocked, the later-joined leaves; then the 1-member rule above.
  - **`invite_to_party(p_public_id uuid) returns void`.** Makes a party with the caller as leader if they have none.
    Errors, checked in this order: 'Not signed in' (42501); 'You cannot join parties' (caller's `friend_reason`);
    'No player with that id'; "That player can't join parties"; 'Already in your party'; 'Only friends can be invited'
    (not friends with every member, or a block); 'This party is full' (4 members); 'Already invited' (a waiting
    invitation from the caller to them under 2 minutes old); 'Too many invitations today' (20 since the caller's
    Malaysia midnight).
  - **`answer_party_invite(p_invite uuid, p_accept boolean) returns void`.** Errors: 'Invitation not found' (not to the
    caller, or not waiting); 'Invitation expired' (over 2 minutes; it is marked expired); declining marks it
    `declined`. Accepting: 'Leave your party first'; 'You cannot join parties'; 'Only friends can join' (re-checked
    against every member); 'This party is full'; then inserts the member and marks the invitation `accepted`.
  - **`leave_party() returns void`** (no error when not in a party).
  - **`say_party(p_line text) returns void`.** Errors: 'Not in a party'; 'Chat is off' (`chat_level = 'none'`);
    'Unknown line'; 'Too fast' (a line under 3 s ago); 'Too many lines today' (200).
  - **`my_party(p_place text default null, p_slot int default null) returns jsonb`.** If the caller is in a party: sets
    their `last_seen = now()`, `place` (only one of the five islands, else null), `slot` (0–49, else null), then runs
    `party_move_on`. Returns:
    `{ party: null | { id, can_say: boolean, members: [{ public_id, name, appearance, leader, online, place, slot, you }], lines: [{ public_id, name, line, at }] }, invites: [{ invite_id, from: { public_id, name }, expires_at }] }`.
    `online` = `last_seen > now() - 30 s`; `name` only when `name_ok`; `lines` are the last 5 under a day old, and
    empty when the caller's `chat_level` is 'none'; `invites` are waiting ones to the caller under 2 minutes old.
  - **Triggers:** after delete on `friendships`: if both were in one party, the one who isn't `auth.uid()` leaves
    (neither: the later-joined). After insert on `player_blocks`: the blocked player leaves the blocker's party.
  - **`tidy_party() returns void`** and `cron.schedule('tidy-party', '30 19 * * *', 'select public.tidy_party()')`:
    deletes lines and invitations over a day old, and runs `party_move_on` on every party.
  - Grants: `invite_to_party`, `answer_party_invite`, `leave_party`, `say_party`, `my_party` to authenticated;
    revoked from public and anon.

- [ ] **Step 1: Write the failing server tests** in `tests/rls/party.test.ts`, `describe.skipIf(!url || !key || !adminEmail || !adminPassword)('parties (live project)')`.
  - `beforeAll`: copy `guest`, `newClient` and the admin sign-in from `tests/rls/friends.test.ts`. Make `teenA`,
    `teenB` (`year - 15`, `year - 14`) and `child` (`year - 9`), approved by the admin (`request_guardian_code` →
    `approve_child`), plus `adultGuest` (2000). Make teenA, teenB and child friends with each other the way
    friends.test does (each adds the other's code). `afterAll`: `leave_party` for each, `remove_child` for the three.
  - **"adult guests can't party; strangers can't be invited":** `adultGuest` inviting teenA fails /cannot join
    parties/; teenA inviting `adultGuest`'s public id fails /can't join parties/.
  - **"an invitation makes a party; accepting joins it":** teenA invites teenB → teenB's `my_party().invites` has one
    from teenA; teenB accepts → both see `party.members` of 2, teenA `leader: true`, each `online: true`.
  - **"every member must be friends with every member":** teenB unfriends the child (`remove_friend`), teenA invites the
    child → /Only friends/; they re-friend before the next test.
  - **"one party each, four at most, one waiting invitation per pair":** inviting teenB again → /Already in your
    party/; teenA invites the child twice → second fails /Already invited/.
  - **"party lines follow chat_level":** teenA says `ready` → teenB's `lines[0].line === 'ready'`; at once again →
    /Too fast/; `say_party('hello')` (after 3.1 s) → /Unknown line/. The admin sets the child's chat off
    (`parental_settings.chat_mode = 'off'` the way `tests/rls/parents.test.ts` does): the child (after accepting
    teenA's invitation) gets `can_say: false`, `lines: []`, and `say_party('ready')` fails /Chat is off/.
  - **"a hidden child leaves at the next poll":** the admin hides the child the way parents.test does
    (`hidden_by_parent`); after teenA's next `my_party()`, the child isn't in `members`.
  - **"blocking removes the blocked player; the leader passes on":** teenB blocks teenA (`block_player`) → teenA is out
    of teenB's party; with teenA leading a party of teenA and teenB, teenA leaves → teenB is leader or the party ended
    (1 member).
  - **"places are stored only for the five islands and only shown to the party":** teenA `my_party('science_island', 2)`,
    teenB `my_party('my_island', 3)` → teenB sees teenA `place: 'science_island', slot: 2`; teenA sees teenB
    `place: null`. After teenB leaves, teenB's `my_party()` shows `party: null`.

- [ ] **Step 2: Write the failing SQL check** `tests/sql/party-ok.sql` (header as `tests/sql/expedition-ok.sql`). It
  picks the two newest `test` users, inserts a party of both directly, and calls the internal helpers as the owner:
  - the tables exist and are closed to players (`has_table_privilege` SELECT/INSERT/UPDATE false for `authenticated`
    and `anon`);
  - `party_move_on`: a member with `last_seen` 6 minutes ago is removed and leadership passes; a member 20 s ago stays;
  - a party reduced to 1 member with no waiting invitation is deleted; with one 1 minute old it stays;
  - an invitation 3 minutes old becomes `expired`, and `answer_party_invite` on it (as its `to_user`, via
    `request.jwt.claims`) fails 'Invitation expired';
  - `my_party` as a member 40 s unseen reports them `online: false`;
  - the internal helpers are not executable by `authenticated`.

- [ ] **Step 3: Run both to see them fail**
  Run: `npx vitest run --config vitest.rls.config.ts tests/rls/party.test.ts` and
  `npx supabase db query --remote --yes -f tests/sql/party-ok.sql`
  Expected: the tests fail on the missing `my_party` / `invite_to_party`; the SQL check reports `ok=false` (tables
  missing).

- [ ] **Step 4: Write the migration** `20261208100000_party.sql` to the Interfaces above, and push it
  (`npx supabase db push --remote --yes`).

- [ ] **Step 5: Run both to see them pass**
  Expected: `Tests  N passed`; `party-ok: ok=true fails={}`; `tests/sql/security-ok.sql` still `problems: 0`.

- [ ] **Step 6: Commit** — `feat(party): parties on the server: invitations, lines, places, triggers`

---

### Task 2: The party in the app: invitations, the party bar and lines

**Files:**
- Create: `src/features/party/partyApi.ts`, `partyWhere.ts`, `PartyInvites.tsx`, `PartyBar.tsx`, `PartyPanel.tsx`,
  `party.test.tsx`
- Modify: `src/features/friends/FriendsPage.tsx` (a party button per friend), the four `DuelInvites` mount points
  (`HomePage.tsx` ×2, `FriendsPage.tsx`, `ArenaPage.tsx`, `WorldPage.tsx`: add `<PartyInvites />`), `WorldPage.tsx`
  (`<PartyBar />`), `src/features/privacy/privacyText.ts` (+ `Privacy.test.tsx`), 7 locale files

**Interfaces:**
- Consumes: Task 1's functions and the `my_party` shape.
- Produces:
  - `partyWhere.ts`: `setPartyWhere(place: string | null, slot: number | null): void`, `partyWhere(): { place: string | null; slot: number | null }` (module state; `{ null, null }` until Task 3 sets it).
  - `partyApi.ts`:
    - types `PartyMember { public_id: string; name: string | null; appearance: Appearance; leader: boolean; online: boolean; place: string | null; slot: number | null; you: boolean }`,
      `PartyLine { public_id: string; name: string | null; line: PartyLineKey; at: string }`,
      `MyParty { party: { id: string; can_say: boolean; members: PartyMember[]; lines: PartyLine[] } | null; invites: { invite_id: string; from: { public_id: string; name: string | null }; expires_at: string }[] }`
      (Task 5 adds `fight`);
    - `PARTY_LINES = ['ready','come_to_boss','wait_for_me','on_my_way','good_job','thanks','one_more','bye'] as const`, `type PartyLineKey`;
    - `partyKey(uid?: string) => ['party', uid]`; `useMyParty(uid?: string)`: TanStack query calling
      `my_party` with `partyWhere()`, `refetchInterval` 3000 in a party, 5000 otherwise;
    - `inviteToParty(publicId: string)`, `answerPartyInvite(id: string, accept: boolean)`, `leaveParty()`,
      `sayParty(line: PartyLineKey)`: throw `PartyError` whose `message` is an i18n key `party.errors.<slug>`, mapped
      from the server messages in Task 1 (unknown → `party.errors.generic`);
    - `leaderOf(p: MyParty['party']): PartyMember | null`.

- [ ] **Step 1: Write the failing unit tests** in `party.test.tsx` (mock `supabase.rpc` as `friends.test.tsx` does):
  - **"an invitation shows Accept and Decline, and accepting calls answer_party_invite":** `PartyInvites` with one
    invite from "Aina" renders an `alertdialog` named `Aina invites you to a party`; Accept calls
    `answer_party_invite` with `p_accept: true`.
  - **"the bar is hidden without a party and lists members with leader, island and offline":** `PartyBar` renders
    nothing for `party: null`; for two members it renders a button named `Party (2)`; opening it shows the leader's
    star, `Science Island` for a member with that place, `away` for `place: null`, and `offline` for `online: false`.
  - **"party lines are buttons only when can_say":** the open panel has 8 line buttons when `can_say`, none when not;
    clicking `Ready!` calls `say_party` with `p_line: 'ready'`; the latest line shows as `Hafiz: Ready!`.
  - **"Leave calls leave_party"**, and **"server errors show their translated text"**: `say_party` rejecting with
    'Too fast' shows the `party.errors.tooFast` English text.
  - **"Friends: each friend has an invite-to-party button":** `FriendsPage` with one friend renders a button named
    `Invite Aina to your party` that calls `invite_to_party` with the friend's public id.
  - **Privacy:** `Privacy.test.tsx` expects a line matching `/While you are in a party, its members see which island you are on/`.

- [ ] **Step 2: Run to see them fail** — `npx vitest run src/features/party src/features/friends src/features/privacy`
  Expected: FAIL (modules missing).

- [ ] **Step 3: Implement** the Interfaces. `PartyInvites` sits below the duel invitation when both show (they must not
  overlap). `PartyBar` is a compact chip in the world HUD that opens `PartyPanel` (a dialog: members, the last 5
  lines, the line buttons, "Go to leader" (Task 3), "Invite friends" linking to `/friends`, Leave); a new line shows
  for 5 s beside the chip. Add `party.*` keys in the 7 locales (line texts per the spec: "Ready!", "Come to the boss",
  "Wait for me", "On my way", "Good job!", "Thanks!", "One more?", "Bye!") and the privacy line in English and Malay.

- [ ] **Step 4: Run to see them pass**, then `npx tsc -b` and `npx vitest run` (whole unit suite).
  Expected: all pass, no type errors.

- [ ] **Step 5: Commit** — `feat(party): invitations, the party bar, lines and the Friends button`

---

### Task 3: The same island: the leader's copy and "Go to leader"

**Files:**
- Modify: `src/features/multiplayer/roomClient.ts`, `useRoom.ts` (+ `roomClient.test.ts`, `useRoom.test.tsx`),
  `src/world3d/World3D.tsx`, `src/features/party/PartyPanel.tsx` (+ `party.test.tsx`)

**Interfaces:**
- Consumes: Task 2's `partyWhere.ts`, `useMyParty`, `leaderOf`; `useGame.setState({ travel: { to } })` (the boat ride,
  as `JettyPanel` sails).
- Produces:
  - `startRoom` options gain `firstSlot?: number` (default 0: the copy tried first) and `onSlot?: (slot: number) => void`
    (called on `welcome`); a full copy still moves to the next (shortcut comment from the spec).
  - `useRoom` state gains `slot: number | null`; `useRoomConnection(place: string | null, firstSlot?: number)`
    reconnects when `firstSlot` changes and differs from the current `slot`.
  - World3D: `firstSlot` = the leader's `slot` when the leader's `place` is this map and I'm not the leader; calls
    `setPartyWhere(roomPlace, slot)` on change and `setPartyWhere(null, null)` on unmount.

- [ ] **Step 1: Write the failing tests:**
  - `roomClient.test.ts` **"starts at firstSlot and reports the slot it joined":** with `firstSlot: 3`, the first
    socket URL ends `/room/greenhaven/3`; a `welcome` calls `onSlot(3)`; a `full` then close moves to `/4`.
  - `useRoom.test.tsx` **"reconnects to the leader's copy when it changes":** rendering with `firstSlot` 0 then 2
    opens a second socket ending `/2`.
  - `party.test.tsx` **"Go to leader sails to the leader's island":** a leader on `science_island`, me on
    `greenhaven`: the button sets `useGame.getState().travel` to `{ to: 'science_island' }`. Disabled, with the text
    `Aina is somewhere you can't follow`, when the leader's place is null; not shown when I lead; disabled while
    `useGame.getState().battle` is set.

- [ ] **Step 2: Run to see them fail** — `npx vitest run src/features/multiplayer src/features/party`. Expected: FAIL.

- [ ] **Step 3: Implement** the Interfaces.

- [ ] **Step 4: Run to see them pass**, then `npx tsc -b` and `npx vitest run`. Expected: all pass.

- [ ] **Step 5: Commit** — `feat(party): the leader's island copy, places for the party, Go to leader`

---

### Task 4: The co-op boss on the server

**Files:**
- Create: `supabase/migrations/20261208100200_coop.sql`, `tests/rls/coop.test.ts`, `tests/sql/coop-ok.sql`
- Modify: `src/features/journal/journal.test.tsx` (glob gains `coop`), `tests/rls/achievements.test.ts` if it lists
  achievements exactly

**Interfaces:**
- Consumes: Task 1's tables, `party_leave_user`, `my_party`; `boss_runs`, `boss_rewards`, `pick_boss_question`,
  `boss_island`, `unlocked`/`unlock_level`/`player_level`, `is_correct`, `question_payload`, `helpers_state`,
  `after_answer`, `local_today`, `level_for_xp`, `player_xp`, `player_wallets`, the boss-runs play-limit trigger,
  `achievement_progress` (latest in `20261207110000_expedition.sql`).
- Produces:
  - **Schema:** `coop_fights (id uuid pk, party_id uuid references parties on delete set null, boss_id text not null, leader uuid not null references auth.users on delete cascade, status text not null default 'forming' check (status in ('forming','active','won','lost','abandoned','cancelled')), round int not null default 1 check (round between 1 and 4), progress int not null default 0, need int not null default 3, created_at, started_at, ended_at)`;
    `coop_events (id bigint identity pk, fight_id uuid not null references coop_fights on delete cascade, user_id uuid not null, kind text check (kind in ('hit','out','emote')), emote text, created_at)`;
    `boss_runs` gains `coop_fight uuid references coop_fights on delete set null`, `right_count int not null default 0`,
    `last_seen timestamptz`, `coop_reward jsonb`, and `status` allows `'out'`. RLS on, no client grants on the new tables.
  - **The boss's island:** `greenhaven` for `guardian`, else `boss_island(boss)`.
  - **Internal helpers** (no grants): `coop_need(p_fight uuid) returns int` = `greatest(3, 2 × fighters with status 'active')`;
    `coop_settle(p_fight uuid)` (on a win: each fighter with `right_count >= 3` → status `won`, reward per the Global
    Constraints into `boss_rewards` (`on conflict do nothing`) and `player_xp`/`player_wallets` only when inserted,
    `coop_reward = { xp, gold, share, already_today, leveled_up }`; every other fighter → `lost`);
    `coop_move_on(p_fight uuid)`:
    - forming and `created_at` over 30 s: ≥ 2 fighters → begins (as `begin_coop`); else → `cancelled`, deleting the
      forming runs;
    - active: no fighter polled for 90 s → `abandoned`, runs `fled`, nothing paid; else fighters unseen for 60 s →
      `out` (an `out` event); no `active` fighter left → `lost` (runs `lost`).
  - **Functions** (all return `coop_state` for the caller unless noted; errors as quoted):
    - `start_coop(p_boss text)`: 'Not in a party'; 'Only the party leader can start a team fight'; 'Unknown boss';
      'Reach level % to challenge this boss'; 'Not on this island' (caller's party place isn't the boss's island);
      'Nobody in your party is here' (no other online member on that island); 'Your party is already fighting';
      'Finish your boss fight first' (an active solo run). Creates the forming fight and the leader's run.
    - `join_coop(p_fight uuid)`: 'Fight not found' (not the caller's party); 'Too late to join' (not forming, or over
      30 s); 'Not on this island'; the level and play-limit errors; 'Finish your boss fight first'.
    - `begin_coop(p_fight uuid)`: leader only, forming, ≥ 2 fighters ('Wait for a friend to join'): status `active`,
      `started_at`, `need = coop_need`, each fighter served a first question.
    - `cancel_coop(p_fight uuid) returns void`: leader only, forming → `cancelled`.
    - `answer_coop(p_fight uuid, p_answer jsonb)`: locks the fight row, then the caller's run. 'This fight has ended';
      "You're out of this fight"; 'Too fast: take a moment to read the question' (1.5 s). Right: `progress + 1`,
      `right_count + 1`, a `hit` event; at `need`: round 4 → `won` + `coop_settle`, else `round + 1`, `progress = 0`,
      `need = coop_need`. Wrong: Second Chance as `answer_boss`, else `hearts - 1`; 0 → `out` + event; no active
      fighter → `lost`. Always `after_answer`. Serves the caller's next question for the fight's current round.
      Returns `{ correct, correct_answer, explanation, wrong_reason, missions_completed, second_chance, totals, reward, state }`
      (`reward` = the caller's `coop_reward` or null).
    - `coop_fifty(p_fight uuid) returns jsonb` `{ hidden: string[] }`: as `use_boss_fifty`, on the caller's run.
    - `coop_emote(p_fight uuid, p_emote text) returns void`: a fighter (in or out); the 6 room emotes; the
      `my_room_card` `can_emote` rule; one every 2 s ('Too fast').
    - `leave_coop(p_fight uuid) returns void`: forming: the leader cancels, a member's run is deleted; active: the
      caller is `out` (keeping `right_count`); no active fighter → `lost`.
    - `coop_state(p_fight uuid)`: a fighter of that fight ('Fight not found'); runs `coop_move_on` first, then sets the
      caller's `last_seen`. Returns
      `{ fight_id, boss_id, status, forming_until, nobody_joined, round, rounds: 4, need, progress, fighters: [{ public_id, name, appearance, hearts, right, status: 'in'|'out', leader, you }], feed: [{ public_id, name, kind, emote, at }], you: { run_id, hearts, right, status, helpers, question, reward, won } }`;
      `feed` is the last 6 events; `question` only while the fight and the caller are active; `nobody_joined` true for
      a fight cancelled by the 30 s rule with only the leader.
  - **Changed:** `start_boss` raises "You're in a team fight" when the caller's active run has `coop_fight`;
    `answer_boss`, `use_boss_fifty` and `flee_boss` ignore runs with `coop_fight` ('Boss battle not found');
    `leave_party` and `party_leave_user` run `leave_coop` for the user's forming or active fight; `my_party` returns
    `fight: null | { id, boss_id, status, forming_until, joined, leader }` for the party's forming or active fight
    (running `coop_move_on` on it), re-created from Task 1; `tidy_party` also runs `coop_move_on` on every forming or
    active fight.
  - **Achievement:** `insert into public.achievements (id, category, goal, sort) values ('better_together', 'social', 1, <next social sort>)`;
    `achievement_progress` re-created from `20261207110000_expedition.sql` adding `better_together` = the user's
    `boss_runs` with `coop_fight is not null and status = 'won'`.
  - Grants: the nine public functions to authenticated; revoked from public and anon.

- [ ] **Step 1: Write the failing server tests** in `tests/rls/coop.test.ts`. `beforeAll`: three teen guests (`lead`,
  `pal`, `third`) approved by the admin and friends with each other (as Task 1); `lead` invites both, both accept; each
  calls `my_party('greenhaven')`. Right and wrong answers come from `tests/rls/answers.ts` (`byId`) as
  `tests/rls/boss.test.ts` does. Wait 1.6 s before each answer. `afterAll`: `leave_party`, `remove_child`.
  Three guests only (decision #20). One long fight carries the first six tests in order; small fights follow.
  - **"only the leader starts; members join; the round size follows the fighters":** `pal` `start_coop('guardian')` →
    /Only the party leader/; `lead` starts → `status: 'forming'`; `pal` and `third` join; `begin_coop` → `active`,
    `need: 6`, three fighters, each with `you.question`.
  - **"each answers their own question and every right answer hits the shared boss":** `pal` right → `progress: 1`;
    `lead`'s `coop_state().progress === 1` and `feed[0]` is `pal`'s hit; `lead` wrong → `lead` hearts 2, `progress`
    unchanged. `pal` `coop_emote('wave')` works; again at once → /Too fast/.
  - **"two right answers at once both count":** `lead` and `third` answer right through `Promise.all` → `progress` up
    by 2.
  - **"own hearts: a fighter with none is out, and the rest go on":** `third` answers one more right (2 right in all),
    then wrong 3 times (Second Chance is level 3; new guests are level 1) → `third` `status: 'out'`, the fight still
    `active`; `answer_coop` by `third` → /out of this fight/. When the round next advances, `need` is 4 (2 in × 2).
  - **"a solo fight is refused during a team fight":** `lead` `start_boss('guardian')` → /team fight/;
    `answer_boss(lead's run_id)` → /not found/.
  - **"the win is decided once and pays by share, only from 3 right" (Review Focus 2):** `lead` and `pal` answer on;
    the final hit is `lead` and `pal` answering right through `Promise.all`. Then status `won`; `lead` and `pal` each
    `you.won: true`, `reward.xp === 150`, and their `totals.xp` rose by exactly 150 over the fight; `third` (2 right)
    `you.won: false`, `reward: null`, XP unchanged. `lead`'s `achievement_progress` has `better_together` 1 and
    `boss_slayer` ≥ 1.
  - **"the leader leaving a forming fight cancels it":** a new fight, forming: `lead` `leave_coop` → `pal`'s
    `my_party().fight` is null.
  - **"leaving a running fight doesn't end it":** a new fight (lead, pal), begun: `lead` `leave_coop` → `pal`'s state
    still `active`; `pal` leaves → `lost`.

- [ ] **Step 2: Write the failing SQL check** `tests/sql/coop-ok.sql`: with the two newest `test` users, insert a
  party, a fight and their runs directly, then:
  - a forming fight 31 s old with 2 fighters → `coop_move_on` makes it `active`; with 1 → `cancelled`, runs deleted;
  - an active fight with one fighter unseen 61 s → that run `out`, an `out` event; both unseen 61 s → `lost`;
  - both unseen 91 s → `abandoned`, runs `fled`, no `boss_rewards` row added;
  - `coop_settle` on a won fight with rights 8, 4 (that fighter `out`) and 2 → XP 150, 75 and nothing; statuses
    `won`, `won`, `lost` (an out fighter keeps their share);
  - `coop_settle` for a fighter who already has today's `boss_rewards` row for that boss → `coop_reward`
    `already_today: true, xp: 0`, and their XP unchanged (the daily limit shared with solo);
  - the new tables are closed to players; the helpers aren't executable by `authenticated`.

- [ ] **Step 3: Run both to see them fail.** Expected: missing functions; `coop-ok: ok=false`.

- [ ] **Step 4: Write the migration** to the Interfaces; push it; add `coop` to the journal test's glob.

- [ ] **Step 5: Run to see them pass:** `coop.test.ts`, `coop-ok.sql` (`ok=true`), `party.test.ts` and `party-ok.sql`
  again, `tests/rls/boss.test.ts`, `story.test.ts`, `trophies.test.ts`, `achievements.test.ts`, `security-ok.sql`
  (`problems: 0`), and `npx vitest run src/features/journal`.

- [ ] **Step 6: Commit** — `feat(coop): the co-op boss on the server`

---

### Task 5: The co-op boss in the app

**Files:**
- Create: `src/features/coop/coopApi.ts`, `BossChoice.tsx`, `CoopJoinPrompt.tsx`, `CoopPanel.tsx`, `CoopResume.tsx`,
  `coop.test.tsx`
- Modify: `src/game/store.ts` (`coop: string | null`, in `worldPaused`), `src/features/battle/BossPanel.tsx`
  (`BossGate` shows `BossChoice` first when a fight together is possible), `src/features/world/WorldPage.tsx`
  (mount `CoopPanel`, `CoopJoinPrompt`, `CoopResume`), `src/features/party/partyApi.ts` (`fight` in `MyParty`),
  `src/features/journal/achievements.ts`, 7 locale files

**Interfaces:**
- Consumes: Task 4's functions and shapes; `QuestionCard`, `HelperBar`, `MIN_READ_MS`, `Rewards`, `LevelUp`,
  `useProgressRefresh` from the solo boss; `EMOTES`/`EMOTE_ICON` from `useRoom.ts`.
- Produces:
  - `coopApi.ts`: types `CoopState`, `CoopResult` (the Task 4 shapes); `startCoop(boss)`, `joinCoop(id)`,
    `beginCoop(id)`, `cancelCoop(id)`, `answerCoop(id, answer)`, `coopFifty(id)`, `coopEmote(id, e)`, `leaveCoop(id)`;
    `useCoopState(id: string | null)` polling 1000 ms while `forming` or `active`; errors as `CoopError` with
    `coop.errors.<slug>` keys (the solo "Too fast…" message maps to the solo key).
  - `MyParty.fight: { id: string; boss_id: BossId; status: 'forming' | 'active'; forming_until: string; joined: boolean; leader: boolean } | null`.
  - `useGame.coop: string | null` — the open fight.

- [ ] **Step 1: Write the failing unit tests** in `coop.test.tsx` (mock the rpc calls):
  - **"the leader with a friend on the island chooses; alone sees the solo fight":** `BossGate` for `abacus_titan`
    with a party whose other member is online on the boss's island and I lead → buttons `Fight together` and
    `Fight alone`; with no such member → the solo panel as today. `Fight together` calls `start_coop` and sets
    `useGame` `coop` to the fight id and `boss` to null.
  - **"members get a join prompt, not during a battle":** `MyParty.fight` forming, not joined, not leader →
    `CoopJoinPrompt` shows `Aina is fighting the Abacus Titan` with `Join`; hidden while `useGame.battle` is set;
    `Join` calls `join_coop` and opens the fight.
  - **"forming: the leader starts or cancels; nobody joined offers the solo fight":** the leader sees joiners and
    `Start` (disabled with only the leader); a `cancelled` state with `nobody_joined` shows `Nobody joined` with
    `Fight alone` (sets `useGame.boss`) and `Close`.
  - **"the fight shows the shared health, every fighter and the feed":** an active state with `need: 6, progress: 2`
    renders the health at 4 of 6 for the round, each fighter's hearts and right count, `out` for an out fighter, and
    `Hafiz hit the boss!`; answering calls `answer_coop` no sooner than `MIN_READ_MS` after the question showed.
  - **"after the fight: your share, or why not":** `won` with `you.reward { xp: 94, gold: 50 }` shows them;
    `won` with `you.won: false` shows `You needed 3 right answers to share the win`; `lost` and `abandoned` show their
    texts.
  - **Review Focus 1, "a phone that slept comes back to an ended fight":** `CoopResume` with `fight` null and a stale
    `useGame.coop` → `CoopPanel` polls, gets `out`/`lost`, and shows the result with `Close` (no question, no retry
    loop: `coop_state` called once more at most after the ended state).
  - **"emotes work in the fight, also when out":** the emote button opens the 6 emotes; `👋` calls `coop_emote` with
    `p_emote: 'wave'`; it is there for an out fighter too.
  - **"an active fight I'm in reopens by itself":** `MyParty.fight` active and joined, `useGame.coop` null →
    `CoopResume` sets `useGame.coop`.
  - **"Leave fight asks first":** `Leave fight` then confirm calls `leave_coop`.
  - Achievements: `achievements.ts` has `{ id: 'better_together', category: 'social', goal: 1 }` (the journal test
    checks it against the migration).

- [ ] **Step 2: Run to see them fail** — `npx vitest run src/features/coop src/features/battle src/features/journal`.
  Expected: FAIL.

- [ ] **Step 3: Implement** the Interfaces. `CoopPanel` uses the solo boss's layout and classes (left column: boss,
  health, fighters, feed, `Leave fight`, an emote button; right: the question and helpers; on `short:` phones the
  same split as the solo boss). Sounds as the solo boss (`correct`, `wrong`, `victory`, `defeat`). Add `coop.*` keys
  and `better_together` in the 7 locales.

- [ ] **Step 4: Run to see them pass**, then `npx tsc -b` and `npx vitest run`. Expected: all pass.

- [ ] **Step 5: Commit** — `feat(coop): fight together: the choice, the join prompt, the fight and resuming`

---

### Task 6: Co-op numbers in `/admin`

**Files:**
- Create: `supabase/migrations/20261208100300_coop_stats.sql`
- Modify: `src/features/admin/PlayerNumbers.tsx` (+ `PlayerNumbers.test.tsx`), `tests/rls/stats.test.ts`, 7 locale
  files

**Interfaces:**
- Consumes: `admin_stats(p_days int)` (latest in `20261206100200_admin_stats_missions.sql`), Task 4's tables.
- Produces: `admin_stats` result gains
  `coop: { started: int, won: int, lost: int, abandoned: int, right_per_fighter: numeric | null }` for fights started
  in the period whose leader is a real player (the function's `real_players`); `right_per_fighter` is the average
  `right_count` of their runs, rounded to 1 decimal.

- [ ] **Step 1: Write the failing tests:** `stats.test.ts` **"admin_stats has the co-op numbers"** (the admin's call
  returns `coop` with the five keys, numbers ≥ 0); `PlayerNumbers.test.tsx` **"shows team boss fights"** (a `coop` of
  started 4, won 3, right per fighter 6.5 renders `Team boss fights`, `4`, `3 won` and `6.5`).
- [ ] **Step 2: Run to see them fail.** Expected: FAIL.
- [ ] **Step 3: Write the migration** (re-create `admin_stats` from the latest version, adding `coop`), push it, and
  add the row to `PlayerNumbers`.
- [ ] **Step 4: Run to see them pass**, plus `security-ok.sql`. Expected: pass; `problems: 0`.
- [ ] **Step 5: Commit** — `feat(admin): co-op numbers in player numbers`

---

### Task 7: The two-device browser test, phone fit, docs and the full check

**Files:**
- Create: `tests/e2e/coop.spec.ts`
- Modify: `playwright.multiplayer.config.ts` (`testMatch: ['multiplayer.spec.ts', 'coop.spec.ts']`), `CLAUDE.md`
  (`npm run test:e2e:mp` runs the two-player and co-op tests), `docs/decisions.md` (#95), `docs/TRACKER.md`,
  `docs/CHANGELOG.md`, `docs/IMPROVEMENT_ROADMAP.md` (Phase 6 status), `docs/PRODUCT_AUDIT.md` (C1, C2 status),
  `docs/REWARD_ECONOMY.md` (the co-op boss row), `docs/TECHNICAL_ARCHITECTURE.md`, `docs/TESTING_REPORT.md` (Phase 6,
  with the owner's two-phone steps)

**Interfaces:**
- Consumes: everything above; `newPlayer`, `enterWorld`, `answerCorrectly`, `promptIs`, `walkUntil`, `sail`, `place`,
  `expectFits` from `tests/e2e/helpers.ts`; the admin client set-up from `tests/e2e/expedition.spec.ts`.

- [ ] **Step 1: Write the browser test** `coop.spec.ts`, one test, two browser contexts:
  - Two teen players (`year - 15`, typed names `Party Lead` and `Party Pal`), each approved by the admin account the
    way `tests/e2e/parents.spec.ts` gets a child's code (approve with `approve_child`; `remove_child` in `afterAll`).
    They become friends through the Friends page by code.
  - Lead invites Pal from Friends; Pal accepts the pop-up. Both enter the world on Greenhaven; each sees the other's
    name tag (as `multiplayer.spec.ts`).
  - Pal sails to Science Island (`sail`), opens the party bar, taps `Go to leader` → `place(pal) === 'greenhaven'`.
  - Lead says `Ready!` → Pal's bar shows `Party Lead: Ready!`.
  - Both stand by the Guardian; Lead opens the boss → `Fight together`; Pal → `Join`; Lead → `Start`.
  - Pal answers right once → Lead's health shows one hit taken within 3 s. Pal answers right once more (2 right), then
    closes the page; a new page in Pal's context opens the world within 60 s → the fight reopens with a question.
  - Lead answers right until won; Lead sees the full reward (150 XP); Pal sees
    `You needed 3 right answers to share the win`.
  - At 740 × 360, 640 × 300 and 844 × 390: `expectFits` and the panel fully in view for the party panel, the party
    invitation, the join prompt and the fight (as `expedition.spec.ts`'s `fitsSideways`), then the axe audit of each.
- [ ] **Step 2: Run it** — `npm run test:e2e:mp`. Expected: `2 passed` (the existing multiplayer test and this one).
  Fix the code, not the test, when it fails for a real reason.
- [ ] **Step 3: Write the docs.** Decision #95 (parties and the co-op boss: the spec's decisions and calls, the
  privacy exception, the shortcut). The owner's two-phone steps in `TESTING_REPORT.md`: two phones, two accounts that
  are friends (parent-approved if under 18), form a party, see each other, Go to leader, a line, a co-op fight with
  one phone locked for 30 s mid-fight, the result on both. Phase 6 marked **built**, with "the real two-phone test
  waits for the owner".
- [ ] **Step 4: The full check:**
  - `npx tsc -b`, `npx vitest run`, `npm run build`, `npm run build:pages` and `npm run check:pages`;
  - every server test file and every online browser test file through the batch runner (its `ONLINE` list unchanged:
    the co-op test runs in `test:e2e:mp`), retrying rate-limited files;
  - `npm run test:e2e:mp`; `npx playwright test tests/e2e/landscape.spec.ts tests/e2e/phone-fit.spec.ts --project=online`;
  - the SQL checks: `party-ok`, `coop-ok`, `security-ok` (`problems: 0`), `events-ok`, `missions-ok`, `focus-ok`.

  Expected: all pass. Anything that fails is fixed or reported, not merged.
- [ ] **Step 5: Commit** — `test(coop): the two-device test, phone fit, docs`
