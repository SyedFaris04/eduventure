# Phase 3: daily and weekly variety — design

Date: 6 December 2026. Roadmap: [IMPROVEMENT_ROADMAP.md](../../IMPROVEMENT_ROADMAP.md), Phase 3. Feature card D1 is in
[PRODUCT_AUDIT.md](../../PRODUCT_AUDIT.md), section 11.

## Intent

Every player gets the same missions every day: three daily (10 right answers, 3 monsters, 5 answers in their first
subject) and three weekly (50 right answers, 12 monsters, 3 story quests), plus a revision mission while topics are
due. "The days look the same" is weak link 3 in the audit. Some missions are also impossible: a player who has finished
the story still gets "Finish 3 story quests" every week.

Phase 3 makes each day's missions different for each player, always doable, and partly the player's choice, without
changing how much they pay. The aim is that players finish their missions and try more kinds of activity each week.

## Goals

- **A larger pool** of mission templates across the activities the game has: right answers, a subject, battles, a
  particular island, harvesting, lessons, the story and visiting a friend's island.
- **Three daily missions chosen by the server** for each player, balanced (the owner's choice):
  1. **learning:** right answers, or right answers in one of the player's subjects;
  2. **recent:** an activity the player has done in the last 7 days;
  3. **new:** an activity the player hasn't done in the last 7 days.
- **One swap a day:** the player can trade one unfinished daily mission for another of the same kind of slot.
- **Weekly missions rotate the same way:** three a week, one per slot.
- **Never an impossible mission,** and every mission still pays once per period.
- **The economy stays put:** three daily missions pay about 75–80 XP and 37–42 gold; three weekly about 300 XP and
  150 gold, as now. `REWARD_ECONOMY.md` replaces the 30 Nov review, with the numbers rechecked.
- **The streak wording** is checked against the research's healthy-engagement rules.
- **Measured in `/admin`:** the mission completion rate per day, and the kinds of activity per active player per week.

## Non-goals

- No change to festival missions or to the Returning revision mission: it stays a fourth daily mission while topics
  are due (decision #29).
- No weekly swap, no mission chains, no "reroll all".
- No mission that needs another player to be online (duels): the arena can't promise an opponent, and there are no fake
  players.
- No notifications, and no friend quests (research item 19, later).

## Anti-goals (failures even if it works)

- **Countdown timers or loss messages** ("2 hours left!", "you missed your missions"). Missions show "Today" and "This
  week", as now. An unfinished mission simply goes.
- **A mission the player can't do**, now or later that day: an island they can't reach, a story that's finished, a
  visit when they have no visitable friend or a parent has turned visits off.
- **Paying twice:** swapping must never re-offer a mission already claimed in that period, and a finished or claimed
  mission can't be swapped.
- **Inflation:** the rotation must not raise the daily or weekly payout.

## Constraints

- The standing rules in `CLAUDE.md`: rewards only through `security definer` functions; every DB change is a migration;
  rules enforced on the server; every button works; age rules on the server.
- Every new string in all 7 locales (a parity test checks).
- Every changed screen fits 740 × 360, 640 × 300 and 844 × 390 without page scrolling, and passes the axe check.
- Server tests for every new and changed function; `tests/sql/security-ok.sql` stays at `problems: 0`.
- Test sign-ins pass `test: true` (decision #84).

## Approaches considered

**What the daily three lean towards (owner chose balanced).**
- **Variety:** two of three are activities not done this week. Pushes breadth, but fewer missions get finished.
- **Habit:** all three from what the player already does. High completion, but the days still look alike.
- **Balanced (chosen):** one learning, one recent, one new, and a swap for the one they don't fancy.

**Where the choice is made.** Only one sensible way: **on the server**, inside `ensure_missions`, which already hands
out each period's missions. Missions pay XP and gold, so the app can't choose them; one shared set for everyone would
ignore each player's level and recent play.

## Design

### The pool

`mission_templates` gains a `slot` column (`learning`, `activity`; null for festival and revision templates, which keep
their own rules). Rewards keep the totals above.

| Template | Period | Slot | Kind | Target | XP / gold |
|---|---|---|---|---|---|
| `d_correct_10` (exists) | daily | learning | `answer_correct` | 10 | 30 / 15 |
| `d_subject_5` (exists) | daily | learning | `answer_subject` | 5 | 25 / 12 |
| `d_defeat_3` (exists) | daily | activity | `defeat_monsters` | 3 | 25 / 12 |
| `d_island_2` | daily | activity | `defeat_island` | 2 | 25 / 12 |
| `d_harvest_5` | daily | activity | `harvest` | 5 | 25 / 12 |
| `d_lesson_1` | daily | activity | `lesson` | 1 | 25 / 12 |
| `d_visit_1` | daily | activity | `visit_friend` | 1 | 25 / 12 |
| `w_correct_50` (exists) | weekly | learning | `answer_correct` | 50 | 120 / 60 |
| `w_subject_25` | weekly | learning | `answer_subject` | 25 | 120 / 60 |
| `w_defeat_12` (exists) | weekly | activity | `defeat_monsters` | 12 | 100 / 50 |
| `w_island_8` | weekly | activity | `defeat_island` | 8 | 100 / 50 |
| `w_harvest_25` | weekly | activity | `harvest` | 25 | 90 / 45 |
| `w_lesson_5` | weekly | activity | `lesson` | 5 | 100 / 50 |
| `w_story_3` (exists) | weekly | activity | `story_quest` | 3 | 80 / 40 |

A day pays 30 or 25 (learning) + 25 + 25 = 75–80 XP; a week 120 + 100 + 80–100 = 300–320 XP.

**Two new kinds:**
- **`defeat_island`:** "Defeat 2 monsters on Science Island". `player_missions` gains `island_id` (like `subject_id`
  for subject missions). A won battle counts when the monster's island matches. It's counted where a win already
  counts for `defeat_monsters` (`after_answer`, reached from `answer_question`).
- **`visit_friend`:** "Visit a friend's island". Counted when the player opens the island of an accepted friend (not
  their own) through `visit_island`, which becomes volatile so it can count.

`lesson` (counted on every lesson completion, replays included) and `harvest` (every harvest) already exist.

### Doable

An internal `mission_doable(p_user, p_template)` decides, on the server:
- `answer_correct`, `defeat_monsters`, `harvest`, `lesson`: always (no tool is needed except for crystal; lessons can
  be replayed).
- `answer_subject`: the player has a subject with questions open to them (`topics_for`); the mission's subject is
  picked from those.
- `defeat_island`: always for a built island with monsters (every island can be reached by boat from the start; no
  island is level-locked).
- `story_quest`: at least one story quest left; the target is the smaller of 3 and the quests left.
- `visit_friend`: the player may visit (`visit_refusal` is null) and has at least one accepted, unblocked friend whose
  island can be visited.

### Choosing (in `ensure_missions`)

Once per period, only when the player has no regular missions for it yet. So a player who already has today's old
missions keeps them, and the new choice starts the next day or week.

**Recent play** is read from what the game already records, over the last 7 days:
- battles won (and on which islands): `encounters`;
- harvesting: `harvest_cooldowns`;
- lessons: `lesson_attempts`;
- story quests: `story_progress`.

Visits are not recorded, so a visit never counts as "recent" and is offered only in the new slot.

For each period:
1. **Learning:** at random, `answer_correct` or `answer_subject` (with a subject picked at random from the player's
   subjects that have questions open to them; with no such subject, `answer_correct`).
2. **Recent:** at random, a doable activity template whose activity the player did in the last 7 days. For an island
   mission, the island is one they battled on. With no recent play (a new player), `defeat_monsters`.
3. **New:** at random, a doable activity template whose activity they didn't do in the last 7 days, and not the same
   template as the recent slot. For an island mission, an island they haven't battled on. If every activity was done
   recently, any doable activity template other than the recent one.

The Returning revision mission and festival missions are added as now.

### Swap

- `swap_mission(p_id uuid) returns jsonb`: daily missions only.
  - Refused when the mission is finished or claimed.
  - Refused when the player has already swapped once in their local day.
  - Refused when the mission belongs to someone else, or to another day.
- It replaces the mission with another doable template from the **same slot**, never one already offered to the player
  that day. Progress starts again at 0, and the swap is recorded (`player_missions.swapped_at`).
- It returns the new mission in the same shape as `my_missions` rows, which gain `slot`, `island` and `can_swap`.

### Missions panel

- Each unfinished daily mission gets a small **Swap** button (an icon with a label) while today's swap is unused. After
  a swap, a short line says "Swapped. One swap a day."
- New copy for the new templates, with `{{island}}` from the existing island names.
- The panel is on Home (the phone lobby's Missions sheet) and in the Journal. It must still fit the phone sizes.

### Measuring it (admin)

`admin_stats` adds, for real players only:
- per day: `missions_given` and `missions_done` (regular daily missions);
- `variety`: over the last 7 days, the average number of activity kinds per active player (battling, harvesting,
  lessons, the story).

`/admin` shows them.

### Streak wording

The research's rules:
- no loss messages or animations;
- shields apply automatically and are never sold;
- players can switch the streak number off;
- under-13s get a weekly view.

The current copy is checked against each, and anything that breaks one is reworded. The result is written into
`REWARD_ECONOMY.md`.

### REWARD_ECONOMY.md

It replaces `ECONOMY-REVIEW-2026-11-30.md`, with every source and sink rechecked from the live database:
- the new mission totals;
- the production buildings;
- festival tokens;
- duel practice, which pays nothing;
- the level-5 step.

## Done when

- **Server tests prove:**
  - each period offers three regular missions, one per slot, each doable;
  - no story mission once the story is finished (or with fewer quests left than the target);
  - no visit mission without a visitable friend;
  - a subject mission names a subject with questions;
  - an island mission names a real island;
  - the swap works once a day, keeps the slot, never re-offers a mission of that day, and refuses finished, claimed and
    other players' missions;
  - every mission pays once per period;
  - island and visit missions count.
- **Unit tests:** the panel's Swap button and its states, and the new copy.
- **`phone-fit`, `landscape` and `a11y`** pass with the Swap button.
- **The economy numbers** are rechecked in `REWARD_ECONOMY.md`.
- **A decision** is recorded: #92, mission rotation.

## Calls I made (the owner can overrule)

- The Returning revision mission stays a fourth daily mission while topics are due, outside the three slots.
- Only daily missions can be swapped, once a day, within the same slot. Progress restarts.
- No duel missions: an opponent can't be promised.
- Visits count only to an accepted friend's island, and only when the player is allowed to visit.
- The new choice starts the day after the release; today's old missions stay.
- Rewards are set so a day pays 75–80 XP and a week about 300 XP, as now.

## Left to the builder

- Existing tests that expect the fixed set (`missions`, `festivals`, `story`, `returning`): updated to the slots, not
  weakened.
- The random choice's exact form (it must be reproducible in tests: pass a seed or test the rules, not the dice).
- The panel's Swap button layout within the phone sizes.
- The wording of the new missions in the 7 locales.
