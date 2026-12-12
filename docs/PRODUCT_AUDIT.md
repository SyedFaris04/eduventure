# EDUVENTURE product audit (Phase 0, 5 December 2026)

Written for the owner and anyone planning the next phases. This is the Phase 0 audit from the product evolution brief.
It updates [the 28 November audit](AUDIT-2026-11-28.md) and changes no code.

**Version audited:** `main` at `8935b92` (2 December 2026), Android build 52.

**Evidence and its limits:**

| Evidence | When | Result |
|---|---|---|
| Unit tests (`npx vitest run`) | 5 Dec | 687 passed, 1 skipped |
| Live database, read-only counts | 5 Dec | See section 2 |
| Code inspection: 34 feature folders, 108 migrations, 36 server test files, 21 browser test files | 5 Dec | — |
| Server tests (`tests/rls`) and browser tests (`tests/e2e`) | Not rerun today | Their last recorded runs (29 Nov–2 Dec) are in [TRACKER.md](TRACKER.md) |

The server and browser tests weren't rerun because they create accounts in the live database and use up the guest
sign-in limit that real players share (decision #59). Where a status below relies on an earlier run, its date is given.

**Status key** (from the brief):

| Key | Meaning |
|---|---|
| A | Implemented and verified |
| B | Implemented, needs real-device testing |
| C | Partially implemented |
| D | Planned or wanted, not implemented |
| E | Broken or needing improvement |
| F | No longer required |

---

## 1. Architecture

| Part | What it is |
|---|---|
| Game client | React 19, TypeScript 7, Vite, Tailwind 4, zustand, TanStack Query, i18next with 7 languages |
| 3D world | React Three Fiber and three.js, with KayKit models; Low, Normal and High graphics |
| Server | Supabase Postgres. Row-level security on every table, and server functions (`security definer`) for every rule about XP, gold, items, answers, rewards and placement. 108 migration files |
| Content | Questions and lessons are JSON files in `content/`. Tests check them (and run every code sample) before a script turns them into migrations |
| Multiplayer | A Cloudflare Worker with one Durable Object room per island (`server/rooms`), showing at most 12 players per room. It carries positions and emotes only; Supabase keeps every safety rule |
| Social data | Friends, chat, duels and the arena are Supabase functions that the app checks on a timer (every 4–30 seconds) |
| Website | A second Vite page (`site/`) that reuses the game's 3D code |
| Android | A Capacitor app that opens the hosted game. GitHub Actions tests, publishes and builds the signed APK on every push to `main` |
| Tests | 687 unit tests; 36 server test files that run against the live database; 21 Playwright browser test files |

**Assessment:** the architecture is sound for the current scale. The client can't change anything of value, and new
content needs no code change. The weak spots are operational, not structural (section 9).

---

## 2. What the live database shows (5 December)

| Measure | Value | What it means |
|---|---|---|
| Published questions | 630 | All questions are approved and live |
| Lessons | 144, **all "in review"** | None is approved yet |
| `allow_draft_questions` switch | **on** | The 144 unreviewed lessons **are served to players**. This breaks the standing rule "published only after a person approves", and was finding C1 of the 28 Nov audit |
| Accounts | 1,711, of which 1,710 are guests | Almost all were made by automated tests (decision #59) |
| New accounts in the last 7 days | 391 | Mostly test runs |
| Accounts that battled in the last 7 days | 102 | Real players can't be told apart from test accounts |
| Duels ever played / friendships | 4 / 3 | Only test activity; nobody really uses duels or friends yet |
| Teacher classes | 6 | Test classes |
| Festivals not yet over | 6 | The festival calendar is filled ahead |

**The most important consequence:** nobody can currently measure real use. There are no analytics, and test accounts
are mixed in with real players in the same database.

---

## 3. Feature status

### Accounts, onboarding and safety

| System | Status | Evidence and notes |
|---|---|---|
| Guest play, age bands, onboarding, character creator | A | First-run and phone-fit browser tests |
| Email sign-up and password reset | C | Uses Supabase's built-in email, which sends only a few emails an hour. Custom SMTP is still an open owner task |
| CAPTCHA on guest sign-ups | D | Decision #14 requires it before public launch. *5 Dec: it comes at the launch, together with a separate test project (decision #88)* |
| Parent approval, play limits, friend-chat switch | A | `parents` server test |
| Break reminder (every 40 minutes, for every player) | A | Unit tests |
| Privacy page | C | Built (decision #58). It still needs a lawyer's check and a contact address. *5 Dec: brought up to date with friends, chat, the arena, visits, the room server and the owner's totals* |
| Terms of use | C | *Built 5 Dec (decision #87)*; it still needs a lawyer's check |

### World and gameplay

| System | Status | Evidence and notes |
|---|---|---|
| Five islands, Greenhaven to Technology City; movement, camera | A | World and islands browser tests |
| Weather | B | Unit tests and checked by eye. Its drawing cost on a real phone hasn't been measured |
| Monsters, battles, bosses with phases and trophies | A | `battles`, `boss` and `trophies` server tests |
| Story "The Lost Knowledge": 5 chapters, 25 quests, guided first adventure | A | `story` server and browser tests |
| Hidden treasure chests (15) | A | `treasure` server and browser tests |
| Harvesting and crafting | A | `harvest` and `slash` server tests |
| Defeat cutscene | A | Unit tests and the battle browser test |
| Customise controls, floating joystick, move mode | B | Unit and browser tests. Not yet tried with a real thumb |

### Learning

| System | Status | Evidence and notes |
|---|---|---|
| Question bank: 630 published, 25 subjects, 8 question types, curriculum tags (KSSR/KSSM, TP level) | A | Content tests and live count |
| Answer keys hidden until the player answers | A | `rls` and `marking` server tests |
| Adaptive difficulty: Elo ratings aimed at a target chance of success | A | `difficulty` server test (decision #33) |
| Spaced revision: topics return on a memory timer as Returning monsters | A | `returning` server test (decision #29) |
| Topic mastery with **six** levels and stated criteria | A | `mastery.ts` and its unit tests. A topic needs 3 tries to leave "exploring", a spaced review to reach "confident" and 6 tries plus a week remembered for "mastered" (decision #61). The brief suggests five levels; six already exist and are stricter |
| "My learning" dashboard and skill trees | C | Each subject has ordered learning paths. The brief's Knowledge Tree also wants links between topics (prerequisites), learning objectives, and quests attached to each topic. None of those exist |
| Wrong-answer explanations ("Why not?"), and what each answer did in battle | A | Decisions #69 and #29 |
| A learning summary after a battle or lesson (topics practised, mastery change, suggested revision) | D | Battles show each answer, but there's no summary at the end |
| "Recommended next activity" | C | The learning page lists topics due for revision. Nothing recommends one next step |
| Duel answers counting towards mastery | D | `duels.sql` doesn't update `topic_mastery` (a known limit from decision #78) |
| Code Academy (12 courses) and Language Hall | A (engine), **E (content)** | The lesson engine is tested; all 144 lessons are unreviewed but served (section 2) |
| Question and lesson review in `/admin` | A | `review` server test |

### Progression, economy and events

| System | Status | Evidence and notes |
|---|---|---|
| XP, levels, level unlocks, titles | A | `unlocks` server test |
| Daily missions (3, plus a Returning one when topics are due) and weekly missions (3) | A | `missions` server test |
| Mission variety | A (Phase 3, 6 Dec) | Each player's own three missions a day and a week (learning, recent, new), always doable, one swap a day (decision #92; `missions` server test, `missions-ok.sql`). Was **D**: every player got the same missions every day |
| Forgiving streaks with earned shields | A | `streaks` server test (decision #30) |
| Achievements and the Adventure Journal | A | `achievements` server test |
| Shop, gold, items | A | `shop` server test; [economy review](REWARD_ECONOMY.md) |
| Production buildings | A (rules), B (real time) | `production` server test. Collecting after real hours have passed hasn't been checked |
| Festivals: dates in the database, own tokens, festival missions, stall, admin preview | A | `festivals` server test (decision #41) |
| A general event system: event hub, community goals, event objectives, admin create and schedule | B | *Since 7 Dec (decision #93):* events with goals, capped rewards and history, made and scheduled in `/admin`, and an Event Hub; festivals are events too. Community goals come in Phase 6 |

### Pet and My island

| System | Status | Evidence and notes |
|---|---|---|
| Knowledge pet: egg, evolution, personality, play, memories, hints, teach-your-pet, dressing | A | `pet` and `teach` server tests |
| My island: building, 50 items, Knowledge Museum, trophies | A | `island` server test |
| Visiting a friend's island by code | A | `visits` server and browser tests |
| A public island showcase, or competitions | D | Visits are by code only, by design (decision #67) |

### Social and multiplayer

| System | Status | Evidence and notes |
|---|---|---|
| Room server: see other players, emotes, hide, block, report | A (server), B (two people) | Live check on 30 Nov: two test players saw each other move. Not yet tried by two real people on two devices |
| Camp boards (notes that are safe by age) | A | `board` server test |
| Friends and friend chat (typed text for 13+, phrases for under-13s) | A | `friends` server test. Uses timed checks, not live updates |
| Duels, arena, rank titles, weekly leaderboard | A (server), B (two phones) | `duels` server test. No live duel has been played between two phones |
| Reports and moderation pages | C | Players and notes can be reported, and admins see the reports. Reporters are never told what happened |
| Parties and the team boss fight | A (server), B (two phones) | `party` and `coop` server tests and the two-device browser test (decision #95). Not yet tried by two real people on two phones |
| Co-op dungeon, clans | D | None exist |
| Explorer's notebooks (lore, pet charms, museum keepsakes) | A (server), C (content) | `lore` server test, `lore-ok.sql`, the browser test (decision #96). The 25 pages wait for the owner's review |

### Parents, teachers and admin

| System | Status | Evidence and notes |
|---|---|---|
| Parent weekly report | A | `parents` server test. It shows minutes and days played, streak, questions, right answers, lessons, three strong topics, three topics to practise, and the TP level per topic. The six mastery levels per subject aren't shown |
| Teacher classes: class code, sharing on WhatsApp, topic and TP quests with due dates, a report per student | A | `classes` server test |
| Class challenges: everyone's challenge or class goal, in the Event Hub, one class reward a week | A (server), C (use) | `classChallenge` server test, `class-ok.sql`, the browser test (decision #97). No real class has used it yet |
| Teacher mastery overview and export | D | The class report has days, questions, right answers and quest progress per student, but no topics or mastery, and no export |
| Admin: question and lesson review, feedback inbox, player and note reports, festival preview | A | `review` and `feedback` server tests |
| Admin statistics | C | *Player numbers since 5 Dec (decision #85)* |

### Platform

| System | Status | Evidence and notes |
|---|---|---|
| Web game and website | A | `check:pages` and the release run (2 Dec) |
| Android APK (build 52), app icon and splash | B | Builds on every push. Icon, splash, music pause, weather and controls haven't been seen on a real phone |
| Phone-sized layouts (740 × 360, 640 × 300, 844 × 390) | A | `landscape` and `phone-fit` browser tests |
| Automated accessibility check (axe) | A | `a11y` browser test (decision #70) |
| Manual screen-reader audit | D | |
| Analytics | C | *Basic player numbers in `/admin` since 5 Dec (decision #85)*; event and co-op numbers come later |
| In-game feedback button | A | `feedback` server test |

**No system is classed F (no longer required).**

---

## 4. The current game loops

**The main loop already matches the brief's target loop:**

explore an island → an NPC gives a story quest → battle monsters by answering questions → earn XP, gold and pet
points → spend them on items, the pet and My island → unlock the next island, boss and chapter.

**Side loops:**
- daily and weekly missions;
- Returning monsters (revision);
- harvesting, building and production;
- friends, duels and the arena;
- festivals.

**Weak links in the loop:**
1. **The player rarely chooses the subject.** Each island decides it. Revision and teacher quests are the only routes
   to a particular topic.
2. **There's no moment of reflection.** A battle ends with rewards, not with what was learned.
3. **The days look the same.** The same missions come every day, and nothing changes between festivals.
4. **After chapter five** (25 quests), the long-term goals are mastery and collecting, and nothing points the player
   to them.
5. **Everything is played alone.** Players can see each other, chat with friends and duel, but they can't do
   anything together.

**Passive play doesn't beat learning.** The gold mine at its top level pays at most about 160 gold per full store. A
session of about ten battles earns about 300 gold ([economy review](REWARD_ECONOMY.md)).

---

## 5. Economy

There's one currency, gold, earned only through play. Festival tokens and harvested materials each have one clear
purpose. Nothing can be bought with money.

Farming is closed:
- a repeated question pays nothing;
- a boss pays once a day;
- quests and chests pay once;
- missions pay once a period;
- duels pay no gold or XP.

**What new features must respect:**
- every new reward goes through a server function, with a once-only or per-period limit;
- event and co-op rewards should be cosmetic, or paid in festival or event tokens, not in large amounts of gold;
- learning stays the main faucet.

---

## 6. Security

**Strengths (verified by server tests):**
- the client can't write XP, gold, items, ratings or rewards;
- answer keys stay hidden until the player answers;
- age rules are enforced in the database;
- chat is filtered, and under-13s can only choose ready-made phrases;
- friends are added only by code.

**Risks, most serious first:**
1. **Unreviewed lessons are live,** because the draft switch is on.
   *Fixed 5 Dec: the owner published all 144 lessons, and the switch is off.*
2. **Tests run against the production database** (decision #59). This mixes test data with real players' data, uses
   up the guest sign-in limit, and makes measuring anything impossible.
3. **No CAPTCHA on guest sign-ups.** A script could create accounts without limit, apart from Supabase's hourly
   limit.
4. **The repository is public,** so answer keys can be read on GitHub (the owner's choice). This matters most for the
   arena and leaderboard. Duels pay no gold, which limits the harm.
5. **No custom SMTP,** so sign-up and reset emails fail beyond a few an hour.
6. **Backups aren't verified.** Nobody has checked which backups the current Supabase plan keeps, or tried a restore.
7. **Reporters get no feedback,** and nobody is named as moderator for the report queue.

---

## 7. Performance

- **Measured on the website** (simulated 4G):
  - phone: 299 KB, largest content 2.2 s;
  - laptop: 847 KB, 0.55 s.
- **Not measured:** frame rates on a real low-end Android phone for any graphics level, including the new weather.
  This is the largest unknown for Malaysian school pupils, who mostly play on phones.
- **Polling:**
  - friend chat checks every 4 seconds;
  - duels check every 5 seconds;
  - other lists check every 20–60 seconds.

  This is fine for tens of players. At hundreds of players online it means many database calls a minute, and live
  updates would be the upgrade.

---

## 8. Testing

**Strong:**
- unit tests for logic and screens;
- server tests that try to cheat;
- browser tests for phone sizes and accessibility;
- content tests that run every code sample.

**Gaps:**
1. **No real-device test pass.** Phone frame rates, two-phone multiplayer, a live duel, controls by thumb, the app icon
   and splash, and music pausing are all unverified.
2. **Server and browser tests can't run freely,** because they use the live database and its sign-in limit.
3. **No load test** of the room server or the database.

---

## 9. Technical debt

| Item | Cost if left | Suggested fix |
|---|---|---|
| Tests share the production database | No real measurement; sign-in limit clashes; test accounts grow by hundreds a week | **Decided 5 Dec:** keep one project and mark test accounts (decision #84) |
| ~~Festivals are edited in the table editor~~ | ~~Every event needs SQL or a migration~~ | *Done 7 Dec:* `/admin` → Events (feature E1, decision #93) |
| Timed checks for chat and duels | Database load grows with players online | Live updates through the existing room server or Supabase Realtime, when numbers justify it |
| Mission templates don't rotate | Days feel the same | Rotation (feature D1) |
| Supabase CLI 3.1.0 (3.5.0 available) | Minor | Update when convenient |
| Unit tests take about 110 s, mostly setting up jsdom | Slower feedback | Vitest's own suggestion (`pool: 'vmThreads'`) is worth trying later |

---

## 10. Missing systems (compared with the brief)

1. A learning summary after each activity, and a "next best activity".
2. Duel answers counting towards mastery.
3. Knowledge Tree links: prerequisites, objectives and quests per topic.
4. Mission rotation and choice.
5. A general event system: hub, objectives, community goals, admin tools.
6. Co-op play: party, co-op boss, dungeon. Clans come later.
7. Mastery in the teacher report, and a teacher export. The parent report already has most of it.
8. First-party analytics and admin statistics.
9. Launch basics: Terms, CAPTCHA, SMTP, a verified backup, a real-device test pass.

---

## 11. New feature opportunities

Effort is given in this project's working sessions, about one day each:
- **S:** one session;
- **M:** 2–4 sessions;
- **L:** 5 or more sessions.

How these rank is in [FEATURE_PRIORITY_MATRIX.md](FEATURE_PRIORITY_MATRIX.md), and the order in
[IMPROVEMENT_ROADMAP.md](IMPROVEMENT_ROADMAP.md).

### L1. Learning summary after every battle and lesson
- **What:** an end card with right and wrong answers, the topics practised, each topic's mastery change, one line on
  what to revise, and a suggested next step.
- **Why:** reflection and clear feedback are among the strongest learning effects; rewards alone barely help (see the
  research report, item 4).
- **Uses:** the answers already recorded in the encounter, `topic_mastery`, and `masteryLevel()`.
- **Similar today:** the battle shows what each answer did, but there's no end summary.
- **Effort:** S–M.
- **Depends on:** nothing.
- **Risks:** a long card slows play, so it must be skippable and fit a phone at 740 × 360.
- **Success:** players who open the summary return to a weak topic more often within 7 days.

### L2. Next best activity
- **What:** one suggestion on Home and on My learning, in a fixed order:
  1. a revision that's due;
  2. the weakest topic;
  3. the next topic in its path;
  4. a new topic.

  Each suggestion says why it was chosen.
- **Why:** it gives the player a choice of subject (weak link 1) and a goal after the story (weak link 4).
- **Uses:** `due_topics`, `topic_mastery` and the skill trees.
- **Similar today:** the due-topics list.
- **Effort:** S.
- **Depends on:** nothing.
- **Risks:** a suggestion that ignores the player's level, so it must use the player's own level.
- **Success:** the share of sessions that start from the suggestion.

### L3. Duel answers count towards mastery
- **What:** every duel answer updates topic mastery and the memory timer, as a battle answer does. No XP, gold or
  rating changes.
- **Why:** it keeps learning, rating and rewards separate, as the brief asks, while making duels count as practice.
- **Uses:** the same mastery update as `answer_question`.
- **Similar today:** none.
- **Effort:** S.
- **Depends on:** nothing.
- **Risks:** farming mastery by repeated duels with a friend. Count each question once per player per day, and only
  in rounds where the player answered.
- **Success:** a server test proves the limits, and duel players' mastery moves.

### L4. Knowledge Tree links
- **What:** extend the skill trees with prerequisite links between paths, a learning objective per topic (already in
  the question files), and the quests and Returning monsters for each topic. It's shown as a tree the player can
  open topic by topic.
- **Why:** players see how topics connect, and the brief asks for this explicitly.
- **Uses:** `SKILL_TREE`, the question files' `objective` fields, and teacher quests.
- **Similar today:** ordered paths (status C).
- **Effort:** M.
- **Depends on:** L2 for the "next" marker.
- **Risks:** gating basic content behind the tree. The tree never locks content; it only suggests.
- **Success:** players open topics from the tree; nothing gets locked.

### D1. Mission rotation and choice
- **What:**
  - a larger mission pool (lesson, harvest, story, revision, subject, explore an island, visit a friend);
  - each day the server picks three by the player's level and recent play, and the player can swap one;
  - weekly missions rotate the same way.
- **Why:** "the days look the same" (weak link 3), and the brief asks for rotation and choice.
- **Uses:** `mission_templates`, `ensure_missions` and the mission kinds that already exist.
- **Similar today:** a fixed set.
- **Effort:** S–M.
- **Depends on:** nothing.
- **Risks:** missions the player can't do yet (an island not unlocked), so the server picks only doable ones.
- **Success:** mission completion rate, and how many kinds of activity a player does each week.

### E1. Event framework and Event Hub
- **What:**
  - an `events` table that generalises festivals: id, kind, title key, server start and end times, eligibility (age
    band, level), objectives, reward caps, status and audit history;
  - an Event Hub page with active, upcoming and past events, objectives and progress;
  - in `/admin`, screens to create, schedule, preview, end and review an event.

  Festivals become one event kind.
- **Why:** events without a code release, as the brief asks; it removes the SQL editing (section 9).
- **Uses:** festivals (dates, tokens, missions, stall, preview), the admin page and the mission engine.
- **Similar today:** festivals.
- **Effort:** L.
- **Depends on:** analytics (A1) for measuring events.
- **Risks:** migrating festivals without breaking the six scheduled ones; admin mistakes (preview and audit history
  guard against them).
- **Success:** an event created and run entirely from `/admin`, with the server tests passing.

### E2. Community goals with fair contributions
- **What:** an event objective shared by all players. Only learning actions count: a right answer on a new or due
  question, a lesson, a Returning monster. Each player has a daily cap, and the goal scales with the number of
  players taking part, so it's fair at 10 players or 10,000.
- **Why:** collective goals beat individual ranking in the research (item 11), and a community goal is the base of
  three of the brief's events.
- **Uses:** E1, the answer functions and the farming check.
- **Similar today:** none.
- **Effort:** M.
- **Depends on:** E1.
- **Risks:** a goal that barely moves with few players (never fake the numbers, so scaling is essential); farming
  (caps and novelty rules).
- **Success:** most participants contribute; the goal completes in its window.

### E3. Restore the Forgotten Kingdom (second signature event)
- **What:**
  - Chapter six of "The Lost Knowledge": a ruined place (for example the old library of the kampung) is restored in
    stages as the community goal fills;
  - each stage changes the world for everyone and stays after the event;
  - the stage quests reuse harvested materials and learning objectives.
- **Why:**
  - it reuses the story, harvest, missions, festival tokens and 3D props;
  - it needs nobody online at the same moment;
  - the permanent, visible change gives a reason to come back.

  It comes second because a shared goal feels shared only once there are enough real players. Today nobody can tell
  how many there are (section 2).
- **Uses:** E1, E2, story, harvest, islands.
- **Similar today:** the story chapters and the crystal.
- **Effort:** L.
- **Depends on:** E1, E2.
- **Risks:** 3D work for each stage on low-end phones; keep the props in the existing KayKit style.
- **Success:** participation, learning actions per participant, and return during the event window.

### E4. Lost Treasure Expedition (first signature event)
- **What:** a clue chain across islands. Each clue is an educational puzzle whose answer points to a place; the map
  fragments open a final hidden room.
- **Why:**
  - exploration plus learning, and every clue is a solved problem;
  - it plays the same for 5 players or 5,000;
  - it needs only E1, not community goals.

  That makes it the safest first signature event while real player numbers are unknown.
- **Uses:** treasure chests, islands and the question engine.
- **Similar today:** 15 hidden chests.
- **Effort:** M plus content work.
- **Depends on:** E1.
- **Risks:** clues that are too hard for younger players, so clues need versions per age band.
- **Success:** completion rate per age band.
- **Status (8 Dec 2026):** built in Phase 5 (decision #94); the first expedition is a draft with its clues in review.

### C1. Party (2–4 friends)
- **What:** invite friends who were added by code, accept or decline, see each other on the same island, leave, and
  rejoin after a drop. It follows the age and chat rules already in place.
- **Why:** the base of every co-op feature.
- **Uses:** friends, the room server (a party room) and duel invitations.
- **Similar today:** duel invites.
- **Effort:** M.
- **Depends on:** a real two-device check of the room server.
- **Risks:** reconnection edge cases.
- **Success:** a two-device browser test, plus a real two-phone check.

### C2. Co-op boss
- **What:** a party of 2–4 fights an island boss. Each player answers their own questions at their own level. Right
  answers add to shared damage. Rewards follow each player's own right answers, so a passive member earns little.
  The boss has phases (already built).
- **Why:** cooperation is the research's strongest social effect (item 11), and the brief's P3.
- **Uses:** the boss system, `answer_question` and C1.
- **Similar today:** the solo boss.
- **Effort:** L.
- **Depends on:** C1.
- **Risks:** fairness between levels (separate questions solve this); disconnections (the server ends the fight
  cleanly).
- **Success:** co-op fights finished, and right answers per member.

### C3. Co-op Knowledge Dungeon, and C4. Clans
**Later,** after C2 shows co-op works. Clans need moderation people as well as code (section 12).

### P1. Parent report: mastery levels per subject
- **What:** the existing report already covers strong topics, topics to practise and TP levels. This adds the six
  mastery levels per subject, and the child's "next best activity" (L2).
- **Why:** the parent report is the trust hub for Malaysian families (research item 13).
- **Uses:** the parent report function, which already reads `topic_mastery` for an approved child.
- **Similar today:** most of it (status A).
- **Effort:** S.
- **Depends on:** L2.
- **Risks:** surveillance. Show learning data only, and tell the child a parent can see it (ICO standard 11).
- **Success:** parents open the report weekly.

### P2. Teacher mastery overview and export
- **What:** a topic-by-student mastery grid per class, plus a CSV download of the class report.
- **Why:** teachers need areas that need support, and something they can file.
- **Uses:** the class report function and `topic_mastery`, for students whose parents approved sharing.
- **Similar today:** a per-student activity report.
- **Effort:** S–M.
- **Depends on:** nothing.
- **Risks:** privacy, so only students whose parents approved, and no names in shared files beyond the class.
- **Success:** teachers use the grid; quests are set on weak topics.

### A1. First-party, privacy-safe analytics
**Built:** the minimal version 5 Dec 2026 (decision #85); event participation, learning gains and frame rates
9 Dec 2026 (decision #98).
- **What:**
  - count events in our own database (first battle, first quest, day 1 and day 7 return, questions per session,
    mastery gains, event and co-op participation), with no third-party SDK;
  - aggregated numbers in `/admin`;
  - test accounts are marked and left out.
- **Why:** every success measure in this document needs it, and real players can't be counted today.
- **Uses:** the existing tables (most numbers can be computed from encounters, missions and mastery), plus a small
  daily summary.
- **Similar today:** none.
- **Effort:** M.
- **Depends on:** a way to tell test accounts apart.
- **Risks:** collecting more than needed about children. Store counts per day, not behaviour per child, and update
  the privacy page.
- **Success:** the owner can see real day-7 return and questions per session.

### W1. Small world additions
**Built 9 Dec 2026 (decision #96)** as explorer's notebooks. Originally: **Later.** These are lore books on each island that open journal pages, pet accessories earned at learning
milestones, and new island decorations. Each is S, but none fixes a weak link.

---

## 12. What should not be built yet

| Feature | Why not now | When |
|---|---|---|
| Clans or guilds | Shared spaces and group chat need moderators (people) and a reporting process that works first | After co-op (C2) has real use |
| Public island showcase and competitions | Public showing of children's creations needs moderation, and voting rewards popularity | After moderation is staffed |
| "Build Our Future" design voting | The same moderation need | Later |
| Grand Knowledge Tournament | The arena exists but has no real players; a tournament with few players is empty | When the arena has steady real use |
| An Ancient Guardian finale that needs players online together | It breaks "never depend on one exact moment" and needs co-op first | After C2, as an asynchronous event |
| Player-generated content | Moderation and safety | Not planned |
| A second currency, paid items, loot boxes | Decision #72 and the research's "do not build" list | Never |
| Push notifications | They need opt-in and parent controls, and they aren't needed for the current goals | Later, with the research's wellbeing defaults |
