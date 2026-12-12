# Phase 9: launch-ready numbers and real frame rates (design)

Date: 9 December 2026. Roadmap: [IMPROVEMENT_ROADMAP.md](../../IMPROVEMENT_ROADMAP.md), Phase 9. Audit item A1.

## Why

Phase 10 is the public launch. From its first day the owner needs to see three things that nothing measures today:
1. **whether players join events:** festivals, the owner's challenges and Lost Treasure;
2. **whether their learning improves:** topics moving up the six learning levels;
3. **whether the 3D world runs well on players' own phones.**

On 9 Dec the live project has **no real players** (0 accounts since counting began on 5 Dec, test accounts left out).
Nobody has measured frame rates on a real phone either, since that step waits on the owner's phone. So this phase
builds the measuring, and the numbers fill in once players arrive.

## Owner's choice

Option A of three (the owner said "proceed" to my pick):
- **A (chosen):** event participation and learning gains in `/admin`, plus frame-rate readings from real play. Live
  updates for chat and duels are skipped until players exist.
- B: the same numbers with nothing new collected; frame-rate work waits for the owner's phone.
- C: everything in the roadmap, including live updates now.

## Goals

1. **`/admin` → Player numbers** gains three sections: **Events**, **Learning gains** and **Frame rates**.
2. Every number counts real players only (decisions #84 and #85), as totals that never name anyone.
3. Frame-rate readings come from players' own devices without slowing the game.

## Non-goals

- **Live updates for chat and duels (R2):** the roadmap's condition, "if players online justify it", isn't met, and
  it needs a room-server deploy, which is the owner's.
- **Frame-rate improvements themselves:** they wait for readings from real phones.
- **A nightly summary table** (decision #85 says: once there are thousands of players).
- Per-player analytics, outside tools, push notifications.

## Anti-goals (a failure even if it works)

- Anything that names, follows or fingerprints a child: no device model, GPU name, browser string or screen size
  stored, and no player id beside a reading or a level-up.
- Test accounts in the totals, so that the tests' slow software 3D (about 3–7 frames a second) looks like real phones.
- A reading that slows the world, or more than a handful of requests a visit.
- A number a player could push far by calling the function in a loop.

## Approaches

1. **Totals added to as things happen (chosen).**
   - A trigger on the learning rows adds to a daily level-up total.
   - The game sends a few frame-rate readings a visit to a function that adds to a daily total.
   - Event participation is counted on each call from tables that already record who took part.
2. **Everything counted afresh from history:** no new storage. But level-ups can't be rebuilt: the learning row keeps
   only its current state, and the memory timer depends on when each review was due. Frame rates aren't stored
   anywhere.
3. **An outside analytics tool:** ruled out by decision #85 and by children's privacy.

## Design

### A. Events

- **Which events:** every event live, or ended, within the period Player numbers already uses (its day count). Events
  marked test-only are left out. Class challenges keep their own line from Phase 8.
- **Per event:** its English name (festivals by kind), kind, dates, status and three numbers:
  - **played during it:** real players with play minutes between its start and its end (or now);
  - **took part:** real players who made progress:
    - a challenge: a goal contribution;
    - Lost Treasure: joined the expedition;
    - a festival: progress on one of that festival's missions within its dates;
  - **finished:** real players who claimed a reward:
    - a challenge or Lost Treasure: its reward row;
    - a festival: at least one festival mission claimed.
- **Shown as** "took part: 12 of 40 who played (30%) · finished: 5".

### B. Learning gains

- **Levels on the server:** a SQL function `mastery_level(attempts, mastery, strength_days)` mirrors the app's
  `masteryLevel` (`src/features/learning/mastery.ts`). One shared list of cases is checked by both a unit test and the
  SQL check, so the two can't drift.
- **A level-up:** when a learning row is added or changed and its level rises to **Improving**, **Confident** or
  **Mastered**, a trigger adds 1 to that day's total for that level (Malaysia days).
  - Real players only: not test-marked, made on or after 5 Dec.
  - Moves down, and moves into Exploring or Learning, aren't counted. Reaching Learning means the player is
    struggling, not gaining.
- **Shown per day:** topics moved up to Improving, Confident and Mastered, and topics moved up per player who played.
- **Counting starts the day this ships.** There's no backfill, and no real players to backfill anyway.

### C. Frame rates

- **When the game measures:**
  - in the world, after the first 20 seconds;
  - over 30 seconds of visible play, not covered by a panel, with the tab in view;
  - one reading per graphics level per visit (Auto counts as the level it settled on).
- **What it sends:**
  - the platform: web or Android app;
  - the device: phone, tablet or computer. Touch with a short screen side under 600 px is a phone; other touch is a
    tablet; everything else is a computer;
  - the level: Low, Normal or High;
  - the average frames a second, rounded.
- **The server function** (`note_frame_rate`):
  - **Who:** signed-in players only, guests included. Readings from test-marked accounts are quietly dropped.
  - **Limits:** at most one reading per player per 5 minutes; frames a second are clamped to 1–240.
  - **What it stores:** 1 is added to `(day, platform, device, level, band)`. The bands are under 20, 20–29, 30–44 and
    45 or more.
  - **The rate-limit record:** a per-player "last reading" time, overwritten each time and never shown.
- **Shown in `/admin`:** for the period, one row per platform, device and level, with how many readings there were and
  the share in each band. The low-end-phone work starts from the Android and web phone rows.
- **Privacy page** (English and Malay), one added line: the game also counts how smoothly the 3D world runs (frames
  a second, the graphics setting, and whether it's a phone, tablet or computer) as totals that never name anyone.

### D. `/admin`

- The three sections go under the existing Player numbers.
- English only, like the rest of `/admin`.
- Each section has its own empty state ("No events in this period", "No level-ups yet", "No readings yet"). There
  are no made-up rows.

## Constraints

- **The standing rules:**
  - every database change is a migration;
  - functions are `security definer` with `search_path = ''`;
  - nothing can be run by anon;
  - the totals tables are unreadable to players;
  - only admins can call `admin_stats`.
- **Who counts:** real players, as decisions #84 and #85 define them (no `test` mark, made on or after 5 Dec 2026).
  Days are Malaysia days.
- **The test mark grants nothing** (decision #84). Dropping a test account's reading changes nothing the player can
  see.
- **Speed:** the trigger runs on every answer, so it does one lookup by primary key at most and nothing when the level
  doesn't rise.

## Tests (the plan names them)

- **A SQL check** (rolled back):
  - test players are left out;
  - a rise counts once, while a fall, the same level, or a move into Learning doesn't;
  - frame-rate bands, the clamp, the 5-minute limit, and test readings dropped;
  - event participation for a challenge, Lost Treasure and a festival.
- **A server test:**
  - a signed-in player can send a reading;
  - players can't read the totals tables;
  - players can't call `admin_stats`.
- **Unit tests:**
  - the shared level cases;
  - the frame-rate sampler: the warm-up skipped, covered or hidden time ignored, one reading per level, and phone,
    tablet or computer;
  - the three `/admin` sections and their empty states;
  - the privacy line.

## Left to the builder

The exact SQL; how festival missions are matched to a festival's dates; the sections' layout; where in the world loop
the sampler hooks in (beside `sampleAutoQuality`).

## Changed after the final review

- **Level-ups:** a topic counts the first time it reaches a level (`topic_mastery.peak_level`), so a topic that falls
  back and rises again near 60% isn't counted as progress over and over.
- **Frame rates:** at most 3 readings per player per Malaysia day, instead of one per 5 minutes. The 5-minute rule
  dropped the reading for the level Auto settled on, and still allowed 288 a day. A pause is a frame over 1 second
  (as Auto quality's), not 250 ms, so the slowest phones are still read.
- **Privacy line:** it also says whether play is on the web or in the Android app.
