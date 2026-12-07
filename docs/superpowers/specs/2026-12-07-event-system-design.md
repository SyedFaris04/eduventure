# Phase 4: the event system — design

Date: 7 December 2026. Roadmap: [IMPROVEMENT_ROADMAP.md](../../IMPROVEMENT_ROADMAP.md), Phase 4. Feature card E1 is in
[PRODUCT_AUDIT.md](../../PRODUCT_AUDIT.md), section 11.

## Intent

Today the only events are the five festival kinds. Their dates are edited by hand in the database, and anything new
needs a code release. Phase 4 lets the owner run events from `/admin`:
- create an event, schedule it, preview it, end it and review it;
- with every rule checked on the server: times, who can take part, what counts, what it pays, and a history of
  changes.

Festivals move into the same system as one kind of event, so there is one list, one schedule and one history. The aim
is events without a release (the brief's section 9), starting with small personal learning challenges such as "a
week of fractions".

## Goals

- **An `events` model on the server** with:
  - start and end times;
  - eligibility (levels, age bands);
  - objectives built from activities the game already counts;
  - capped rewards and a status;
  - a history of every admin change.
- **Festivals moved into it** without interrupting the live one (the year-end school holiday, until 3 Jan 2027) or the
  four scheduled ones. Their missions, stall, decorations and admin preview keep working unchanged.
- **An Event Hub page** for players, with live, upcoming and past events, each event's goals and their progress, and
  Claim.
- **`/admin` event screens** to create, edit, schedule, preview, end and review an event (and edit a festival's dates).
- **A first event, made entirely in `/admin`.** It is created as a draft for the owner to schedule.
- **`EVENT_SYSTEM.md`,** and a decision recorded.

## Non-goals

- No shared or community goals (Phase 6), no event leaderboards, and no new event art, decorations or items: events
  made in `/admin` use what exists.
- No titles as rewards. A title comes only from a level or the story, there is no "titles you own" list, and a title's
  name is game text in 7 languages, so a new one needs a release.
- No notifications.
- Festivals keep their own missions, tokens and stall. A festival can't be created from `/admin`, because a festival
  kind needs its decorations and items in code. Its dates can be changed there.

## Anti-goals (failures even if it works)

- **The live festival breaks** during the switch: its missions, tokens or stall stop, or its dates shift by a day.
- **Rewards beyond the caps,** or paid twice.
- **One action counting twice,** for example the same answer counted again, or a replayed lesson filling a goal.
- **A player shown an event they can't take part in** (wrong age or level), or allowed to contribute to one.
- **Players able to create, change or end events,** or test events reaching real players.
- **FOMO pressure:** countdown timers or "last chance!" messages. The hub shows end dates, as festivals do.

## Constraints

- The standing rules in `CLAUDE.md`:
  - rewards only through `security definer` functions;
  - every DB change is a migration;
  - rules on the server;
  - age rules on the server;
  - every button works;
  - no fake players.
- Player-facing text in all 7 locales. An event's own name and description are typed in `/admin` in English and Malay;
  the other five languages show the English (the owner's choice). `/admin` stays English.
- Every new player screen fits 740 × 360, 640 × 300 and 844 × 390 without page scrolling, and passes the axe check.
- Server tests for every new and changed function; `tests/sql/security-ok.sql` stays at `problems: 0`.
- Test sign-ins pass `test: true` (decision #84).

## Approaches considered

**What an event can give (owner chose).**
- XP and gold only, capped.
- **XP and gold, capped, plus a keepsake (chosen).** The owner's pick was "an existing shop item or title"; titles were
  then dropped for the reason under Non-goals, so the keepsake is an existing shop item.
- Festival tokens too.

**Festivals (owner chose A, on my recommendation).**
- **A. One events table, and festivals become rows in it (chosen).** One list, one schedule, one history. The old
  `festivals` table becomes a read-only view of the festival rows, so existing festival code keeps working.
- **B. A table for admin events only; festivals stay where they are.** Safest for the live festival and least work,
  but two systems, and festival dates are still edited by hand in the database.

**Event text (owner chose).** Objectives are worded automatically in all 7 languages from the activity and its
target. The admin types only the name and description, in English and Malay.

## Design

### Model (server)

`events`:
- `id` (a slug), `kind` (`festival` or `challenge`), `festival_kind` (for festivals: one of the five kinds);
- `name_en`, `name_ms`, `description_en`, `description_ms` (challenges; festivals use their game names);
- `starts_at`, `ends_at` (timestamps, end exclusive);
- `published_at` (null = draft), `ended_early_at`;
- eligibility: `min_level`, `max_level`, `age_bands` (any of `under13`, `teen`, `adult`);
- rewards: `reward_xp`, `reward_gold`, `reward_item` (a shop item, not a festival item);
- `test_only` (seen and counted only by test accounts, for the automated tests);
- `created_by` and `created_at`.

**Status** is worked out from the server's clock, never stored: draft, upcoming, live, ended (by time or ended early).

**Caps,** checked when an event is saved: at most 3 objectives, 300 XP and 150 gold (about a week of missions), and one
item.

`event_objectives`: an event's numbered goals. Each has a kind, a target, and an optional subject, topic or island.
The kinds:
- right answers;
- right answers in a subject;
- **right answers in a topic** (new);
- battles won;
- battles won on an island;
- harvests;
- lessons finished;
- story quests finished.

`event_contributions` records what counted, once each. The source is what makes an action unique:
- a question, for answers (each question counts once per goal, so repeating it adds nothing);
- the battle, for wins;
- the harvest (node and time);
- the lesson (each lesson once);
- the quest.

A second identical contribution is refused, and progress is the count of contributions.

`event_rewards`: one row per player per event. The reward is paid once, when every goal is complete.

**History:** each admin action (create, edit, schedule, preview, end) is written to the existing `audit_logs` with the
event id and what changed.

### Festivals into events

- A migration copies the six festivals into `events` (kind `festival`), from 00:00 Malaysia time on the first day to
  00:00 on the day after the last.
- It replaces the `festivals` table with a **read-only view** of the same columns (`id`, `kind`, `starts_on`,
  `ends_on`), worked out in Malaysia days. Players and the admin page can read it but never write to it.
- `festival_previews` now points at `events`, and the date-moving trigger moves to `events`.
- Nothing else in the festival code changes. Tests before and after the switch must show the live year-end festival
  with the same dates, its missions and its stall.

### Counting (server)

Triggers on the game's own records feed `event_contributions`, so no game function changes:
- right answers (`question_attempts`);
- battles won (`encounters` reaching `won`);
- harvests (`harvest_cooldowns`);
- lessons finished (`lesson_attempts` reaching `completed`);
- story quests finished (`story_progress.completed_at`).

Each trigger looks only at live, published challenges the player can take part in (and test-only ones for test
accounts), so with no live event it costs one small lookup.

**Late joining:** there is no join step. A player who can take part counts from the moment they play during the event,
however late.

### Player functions and the Event Hub

- **`my_events()`:**
  - live and upcoming events the player can take part in, and past ones they took part in (most recent 10);
  - festivals are listed too, linking to their missions and stall;
  - each challenge comes with its goals, progress and reward, and whether it's complete and claimed.
- **`claim_event_reward(p_event)`:**
  - pays XP and gold, and gives the item if not already owned (once);
  - only when every goal is complete;
  - while the event is live, or up to 7 days after it ends.
- **The Event Hub** (`/events`), linked from Home, the phone lobby's menu and the Journal. It shows:
  - live events: their goals as progress bars, the dates, and the reward;
  - upcoming events: the name and start date;
  - past events: the result.

  Paged on phones.

### Admin

An **Events** section in `/admin`, for admins only:
- the list of events and festivals with their status;
- **create and edit:**
  - fields: name and description (English, Malay), start and end (Malaysia time), levels, age bands, up to 3 goals
    (activity, subject / topic / island picked from what has questions, target), rewards within the caps (an item
    picked from the shop);
  - a live event's goals and rewards can't be changed, only its end;
  - a festival's dates can be changed;
- **schedule** (publish), **preview** (the admin sees the event live in their own hub, and their own play counts), and
  **end now**;
- **review:** players taking part, goals completed, rewards claimed, and the event's history from `audit_logs`.

### The first event

"Fractions Week": answer 20 Fractions questions correctly, win 5 battles on Mathematics Mountains, finish 2 lessons;
100 XP, 50 gold and a common shop item, for every age and level.

It is created as a **draft** through the admin screens (by the browser test), for the owner to schedule. Publishing to
players stays the owner's decision.

### EVENT_SYSTEM.md

For the owner: how to create, schedule, preview, end and review an event; the caps; what counts and what doesn't;
festivals in the system; and how to check an event before it starts.

## Done when

The brief's event tests, as server tests (test-only events on the live project):
- **server time:** before `starts_at` the event isn't live and nothing counts; after `ends_at` (or ended early) nothing
  counts;
- **eligibility:** an under-13 or a player below `min_level` isn't shown the event and their play doesn't count;
- **duplicates:** the same question answered right twice counts once, and the same lesson twice counts once;
- **reward limits:** saving above the caps is refused; Claim before completion is refused; Claim pays once;
- **late joining:** a player who starts after the event began completes it and claims;
- **history:** create, schedule and end appear in the event's history;
- **admin only:** a player can't create, edit, schedule, preview, end or review.

Also:
- **festivals:** the existing `festivals` server test passes before and after the switch, and the live festival's dates,
  missions and stall are unchanged;
- **the browser:** an admin creates "Fractions Week" as a draft in `/admin`, and a previewing admin sees it on the
  Event Hub; `phone-fit`, `landscape` and `a11y` cover the hub;
- `EVENT_SYSTEM.md` and decision #93 are written.

## Calls I made (the owner can overrule)

- **The keepsake is a shop item only** (titles dropped, see Non-goals).
- **Caps:** 300 XP, 150 gold and one item per event.
- **Answers:** each question counts once per goal, and each lesson once per event.
- **No join button:** taking part is automatic for anyone eligible.
- **The claim window:** rewards can be claimed until 7 days after the end.
- **Live events are locked:** their goals and rewards can't be changed once they start.
- **Test-only events** let the automated tests run on the live project without real players seeing them.
- **The first event is left as a draft** for the owner to schedule.

## Left to the builder

- The hub's and the admin form's layouts.
- The objective sentences' wording in 7 locales.
- The test set-up for time-based checks (events with past or future times, ended early).
