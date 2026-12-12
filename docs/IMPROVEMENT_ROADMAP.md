# Improvement roadmap (Phase 0, 5 December 2026)

Written for the owner, as the order of work after the product evolution brief. It continues the
[original roadmap](ROADMAP.md), whose phases 0–7 are built. The evidence is in [PRODUCT_AUDIT.md](PRODUCT_AUDIT.md);
the scores are in [FEATURE_PRIORITY_MATRIX.md](FEATURE_PRIORITY_MATRIX.md).

**How every phase runs** (CLAUDE.md):
1. A short design chat.
2. Small slices that each run before the next starts.
3. Tests and the phase's "done when" list.
4. A report.
5. The owner approves before the next phase.

Effort is in working sessions of about a day.

## Changes from the brief's order, and why

1. **Minimal analytics moves into Phase 1** (it was Phase 9). Every later phase states a success measure, and today
   nothing can be measured: test accounts are mixed in with real players, and there are no counts.
2. **The teacher mastery grid and the parent mastery levels (P1, P2) move into Phase 2** (they were Phase 8). They
   read the same mastery data as the learning features, so building them together is cheaper and shares the tests.
3. **Lost Treasure is the first signature event,** not Restore the Forgotten Kingdom. It plays the same for any number
   of players, and real numbers are unknown (matrix, notes).
4. **Restore the Forgotten Kingdom and community goals move to Phase 6,** after co-op. They need enough real players
   for a shared goal to feel shared.
5. **The remaining documents** from the brief's section 21 are written in the phase that first needs them, so they
   describe built work instead of plans:
   - `TECHNICAL_ARCHITECTURE`, `SECURITY_REVIEW`, `TESTING_REPORT` and `RELEASE_CHECKLIST` in Phase 1;
   - `LEARNING_SYSTEM` in Phase 2;
   - `REWARD_ECONOMY` in Phase 3;
   - `EVENT_SYSTEM` in Phase 4;
   - `CHANGELOG` from Phase 1 on.

---

## Phase 0: audit and research (this phase)

**Delivered:** `PRODUCT_AUDIT.md`, `COMPETITOR_RESEARCH.md`, `FEATURE_PRIORITY_MATRIX.md` and this roadmap. No code was
changed.

**Done when:** the owner approves the order below, or changes it.

## Phase 1: reliability and public readiness (P0)

**Owner tasks** (only the owner can do these):
- review and publish the 144 lessons in `/admin` (decided 5 Dec). **Done 5 Dec;**
- create a Cloudflare Turnstile key, for the CAPTCHA. **At the public launch** (decision #88);
- set up custom SMTP in Supabase;
- arrange a lawyer's check of the privacy page and Terms;
- confirm the Supabase plan's backups, and try one restore;
- play on a real phone, plus a second device, following the checklist.

**My tasks** (status on 5 Dec):
- turn the draft switch off once the lessons are published. **Done;**
- write `RELEASE_CHECKLIST.md`, including the real-device checklist (**done**):
  - frame rates on Low, Normal and High, with weather;
  - two-phone multiplayer;
  - a live duel;
  - the controls editor;
  - the app icon and splash;
  - music pausing;
- wire the CAPTCHA into guest sign-up. **Moved to the public launch** (decision #88), together with a separate test
  project;
- add a Terms page. **Done** (decision #87);
- mark test accounts. **Done 5 Dec:** tests stay on the live project and mark what they create (decision #84);
- add minimal analytics (A1) as daily counts in `/admin`, leaving test accounts out (**done**, decision #85):
  - new players;
  - first battle and first quest done;
  - day 1 and day 7 return;
  - questions per session;
- review every table rule and server function, and write `SECURITY_REVIEW.md`. **Done:** `problems: 0`;
- run the full server and browser suites in batches, and write `TESTING_REPORT.md`. **Done:** every suite passes;
- write `TECHNICAL_ARCHITECTURE.md`. **Done;**
- found on the way and done: the privacy page brought up to date, friend messages really deleted after 30 days
  (decision #86), and four bugs fixed (three on phones or for accessibility, and a welcome page crash).

**Done when:**
- no unreviewed content is served (**met**);
- guest sign-up has a CAPTCHA (moved to the public launch, decision #88);
- emails send through SMTP;
- Terms exists (**met**);
- the real-device checklist passes, or its failures are fixed;
- the admin page shows real-player counts with test accounts left out (**met**);
- every test suite passes (**met**, 5 Dec).

**Effort:** 4–6 sessions, plus the owner's tasks.

## Phase 2: educational intelligence (P1)

**Build** (status on 5 Dec; design in `docs/superpowers/specs/2026-12-05-learning-intelligence-design.md`):
- **L2,** the next best activity. **Done:** "Next for you", with a focus topic boosted 4× (decision #90);
- **L1,** the learning summary after battles and lessons. **Done;**
- **L3,** duel answers count towards mastery, once per question per day, with no XP or rating change. **Done**
  (decision #91);
- **L4,** Knowledge Tree links. **Done,** with a topic sheet and a Next marker;
- **P1,** mastery levels in the parent report. **Done,** with the child's next topic;
- **P2,** the teacher mastery grid and CSV export. **Done;**
- `LEARNING_SYSTEM.md`, which explains the mastery criteria, revision timers and difficulty targets. **Done.**

**Done when:**
- server tests prove that duel mastery can't be farmed and that rewards are unchanged (**met**);
- each new screen fits 740 × 360, 640 × 300 and 844 × 390, and passes the accessibility check (**met**);
- the summary and the suggestion appear after a real battle in the browser test (**met**).

**Measure:** the share of sessions started from the suggestion, and revisits to weak topics within 7 days. `/admin`
now counts both per day ("Followed a suggestion", "Back to a weak topic").

**Effort:** 6–8 sessions.

## Phase 3: daily and weekly variety (P2)

**Build** (status on 6 Dec; design in `docs/superpowers/specs/2026-12-06-mission-rotation-design.md`):
- **D1:** a larger mission pool. **Done** (decision #92):
  - the server picks three doable missions a day by level and recent play (learning, recent, new);
  - the player can swap one;
  - weekly missions rotate the same way.

  The "visit a friend's island" mission is built but switched off until the friend list can open a friend's island.
- check the streak copy against the brief's healthy-engagement rules. **Done:** every rule is met, and nothing needed
  changing;
- update the economy review into `REWARD_ECONOMY.md`. **Done.**

**Done when:**
- a server test shows that rotation never offers an impossible mission and pays only once a period (**met**:
  `missions` server test and `tests/sql/missions-ok.sql`);
- the economy numbers are rechecked (**met**).

**Measure:** mission completion rate, and the kinds of activity done per player each week. `/admin` shows both.

**Effort:** 2–3 sessions.

## Phase 4: event foundation (P2)

**Build** (status on 7 Dec; design in `docs/superpowers/specs/2026-12-07-event-system-design.md`):
- **E1:** **Done** (decision #93):
  - an `events` model, with festivals moved into it without breaking the six scheduled ones;
  - server-controlled times, eligibility, objectives, reward caps, status and audit history;
  - an Event Hub page (`/events`);
  - admin screens to create, schedule, preview, end and review (`/admin` → Events);
- one small first event, made entirely in `/admin`: **"Fractions Week", saved as a draft** for the owner to schedule;
- `EVENT_SYSTEM.md`. **Done.**

**Done when:** the brief's event tests pass (**met:** the `events` server test and `tests/sql/events-ok.sql`):
- the event starts and ends on the server's time;
- eligibility is enforced;
- duplicate contributions are refused;
- reward limits hold;
- late joining works;
- the event appears in history;
- only admins can manage events.

**Effort:** 5–7 sessions.

## Phase 5: first signature event (P2)

**Build:**
- **E4,** the Lost Treasure Expedition:
  - a clue chain across the five islands, with clues per age band;
  - map fragments;
  - a final hidden room;
  - cosmetic rewards, and a museum collectible.

**Done when:** a player of each age band can finish it in the browser test, and every clue has a checked solution.

**Measure:** completion rate per age band, and return during the event window.

**Effort:** 3–5 sessions, plus clue writing.

**Status (8 Dec 2026): built** (decision #94). **Met:** the browser test finishes it as a child, a teen and an
adult, and every clue's spot, landmark and solution are checked by tests. The first expedition is a draft; its clues
wait for the owner's review.

## Phase 6: co-op and community (P3)

**Build:**
- **C1,** a party of 2–4 friends, through the room server;
- **C2,** a co-op boss: each player answers their own questions, the damage is shared, and rewards follow each
  player's own right answers;
- then **E2** community goals and **E3** Restore the Forgotten Kingdom, if the analytics show enough active players.

**Done when:**
- a two-device browser test and a real two-phone test pass;
- disconnecting and rejoining works;
- a passive party member doesn't earn a full share;
- the age and chat rules hold inside a party.

**Effort:** 8–12 sessions.

**Status (8 Dec 2026): built** (decision #95), C1 and C2. **Met:** the two-device browser test (two friends party up,
see each other, Go to leader, a party line, the Guardian together, one page reloaded mid-fight, a fighter under 3 right
answers paid nothing); server tests for the friend and age rules inside a party, disconnecting (offline at 30 s, out of
a fight at 60 s, the fight ending at 90 s) and the reward share. **Changed:** parties run on database functions, not
the room server (the owner's choice). **Waiting:** the real two-phone test, for the owner
([TESTING_REPORT.md](TESTING_REPORT.md)). E2 and E3 wait for real players (0 counted since 5 Dec).

## Phase 7: personalisation and exploration (P4)

**Build:** **W1,** the small world additions: lore books, pet accessories at learning milestones, new decorations.
The island showcase and competitions wait for staffed moderation.

**Effort:** 2–4 sessions.

**Status (9 Dec 2026): built** (decision #96) as one loop: explorer's notebooks found at reading stands, pages opened by
learning, a pet charm at page 3 and a museum keepsake for a finished book. **Waiting:** the owner's review of the 25
pages in `/admin` ([TESTING_REPORT.md](TESTING_REPORT.md)).

## Phase 8: classroom events (P5)

**Build:** teacher-created class challenges on the event framework: a weekly subject challenge, or a class
restoration goal. Teachers can see only their own approved students.

**Effort:** 3–5 sessions.

**Status (9 Dec 2026): built** (decision #97) as class challenges: everyone's challenge or a class goal, set by the
class's teacher, in the Event Hub for the class's members, one class reward a week. **Waiting:** a real class to use it.

## Phase 9: analytics and optimisation

**Build:**
- the full analytics (A1): event and co-op participation, and mastery gains;
- **R2,** live updates for chat and duels, if players online justify it;
- frame-rate work on low-end phones, from the Phase 1 measurements.

**Status (9 Dec 2026): built** (decision #98) as the owner's numbers: event participation, learning gains and frame
rates from players' own devices in `/admin`. **Waiting:** real players. Live updates for chat and duels (R2) wait until
players online justify them; frame-rate work waits for the first readings from real phones.

## Phase 10: public release preparation

**Do:** a full test pass, the release checklist, the changelog, and the store listing if wanted.

**Status (12 Dec 2026):** built, for the website plus the APK download; there is no Google Play listing (owner's
choice).
- The CAPTCHA is ready to switch on (decision #99).
- `RELEASE_CHECKLIST.md` has the launch-day steps and the real-phone steps for Phases 2–9.
- The full test pass is recorded in TESTING_REPORT.
- Launch itself is the owner's: part D of the checklist.

---

## Not planned for now

These are listed in the audit's section 12:
- clans;
- the public island showcase and competitions;
- design voting;
- the tournament;
- player-made content;
- push notifications;
- any second currency, paid item or random paid reward.

## Total effort

Phases 1–6 come to about 28–41 working sessions, plus the owner's tasks and content writing. These are estimates; each
phase's design chat will firm up its own number.
