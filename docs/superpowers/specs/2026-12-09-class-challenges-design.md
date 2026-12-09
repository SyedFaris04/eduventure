# Phase 8: class challenges — design

Written 9 Dec 2026 for the builder of Phase 8 of [the improvement roadmap](../../IMPROVEMENT_ROADMAP.md) ("classroom
events"). The owner handed the decisions to me ("it's up to you"); every point below is my call, listed at the end so
the owner can overrule it.

## Intent

Get classrooms ready before schools are approached: a teacher who tries EDUVENTURE with a class can set a class
challenge in about two minutes, and the class sees it in the game the same day. Today teachers can make a class (children
join only after a parent approves, decision #35), set topic quests and read a mastery grid, but nothing gives the class
a shared aim or a reward, and nothing appears in the Event Hub. On 9 Dec the live project had 18 classes, all made by
the owner or by tests, and no real students in any, so this is built to be ready, kept small and general.

## Goals

- **Two kinds of class challenge**, set by the class's teacher for that class only:
  - **Everyone's challenge:** each student aims for N different right answers in a subject (or one topic of it) before
    the end. Each student's own progress; each who reaches it claims the reward.
  - **Class goal:** the class together reaches M different right answers in a subject. One shared progress bar; when
    the class reaches it, every student who gave at least 3 right answers to it claims the reward.
- **Two minutes to set:** kind, subject (and optional topic), target and length (3, 7 or 14 days), starting now. No
  typing: the challenge's name and goal are written by the game from those settings, in all 7 languages.
- **Students see it in the Event Hub** like any event (a "Class challenge" card with the class name), with Claim.
- **Teachers see their own class's progress:** each student's progress (everyone's challenge) or the class total and
  who has helped (class goal), on the Teacher page. As today, only their own approved students, by character name.

## Non-goals

- Free text from teachers in a challenge (no moderation needed, no translation).
- Rankings or leaderboards of children within a class.
- Teacher verification, school accounts, assignments with marking, homework due dates beyond the challenge's end.
- A themed "restoration" world (E3 Restore the Forgotten Kingdom is not built); the class goal is a progress bar.
- Changes to class quests: they stay as they are.

## Anti-goals

- A child sees another child's progress or a ranking of classmates.
- Anyone outside the class sees or takes part in a class challenge; a student who hasn't been approved by a parent is
  counted.
- XP farmed through many classes or challenges.
- A challenge that counts work done before it started, or a passive student paid for a class goal.
- A panel that scrolls the page on a phone held sideways.

## Constraints

- The standing rules in CLAUDE.md: rewards only through `security definer` functions; every database change a
  migration; nothing reported as working unless it ran; phones sideways (740 × 360, 640 × 300, 844 × 390) with no page
  scrolling, and axe.
- Every new interface word in 7 locales.
- Events (decision #93): counting by triggers on the game's own records, each question once per event, only while
  live; claims until 7 days after the end; caps 300 XP and 150 gold.

## Approaches considered

1. **Class challenges as a new kind of event (chosen).** An event row with `kind = 'class'` and the class's id. It
   reuses event counting (`event_contributions`), the Event Hub card, claims, caps, history and goal text
   (`objectiveText`). Eligibility becomes "a member of that class". The Teacher page gets a small form and a report.
2. **Extend class quests.** One teacher screen, but showing them in the Event Hub and handling claims and rewards would
   copy what events already do.
3. **A separate classroom system.** Rebuilds both. Dropped.

## Design

### Making one (Teacher page, per class)

```
Class challenge for 5 Bestari
 ( ) Everyone's challenge   (•) Class goal
 Subject [Mathematics ▾]  Topic [any ▾]
 Target  [ 200 ] right answers together      Length (•) 1 week ( ) 3 days ( ) 2 weeks
                                              [Start the challenge]
```

- Subjects and topics come from the same catalogue as class quests.
- Targets: everyone's challenge 5–50 (default 15); class goal 10–2,000 (default 10 × the number of students, at least
  10).
- It starts at once and ends after the chosen length. One live class challenge per class at a time. The teacher can
  end it early; it can't be edited once started (a mistake is ended and set again).
- The server checks the teacher owns the class, the subject and topic exist, and the limits.

### Taking part (students)

- Every member of the class (already parent-approved for under-18s) sees the challenge in the Event Hub while it is
  live: "Class challenge · 5 Bestari", the goal written by the game ("Answer 15 different maths questions right"), their
  own progress, the end date, and for a class goal the class total and how many classmates have helped (a number, never
  names).
- Counting uses the event triggers: a right answer in the subject (or topic) counts once per question, only while the
  challenge is live and the player is in the class. Work from before the start never counts.
- A student who leaves the class (or whose parent removes the class) stops counting and can't claim.

### Rewards

- Everyone's challenge: **100 XP and 50 gold** when the student reaches the target.
- Class goal: **100 XP and 50 gold** to each student with at least 3 right answers towards it, once the class total
  reaches the target.
- Claimed in the Event Hub until 7 days after the end, like events. **At most one class challenge reward per student per
  7 days**, across all their classes, so a teacher (or anyone making classes) can't be a source of farmed XP. A second
  claim in that week says when the next one can be claimed.

### Teachers' view

- On the class's card on the Teacher page: the live challenge (or the last one), its end date, End now, and:
  - everyone's challenge: each student's progress and who has reached it;
  - class goal: the class total and each student's share.
- Only the class's own members, by character name, as the existing report.

### Server

`events` gains `kind = 'class'` and a `class_id`; `event_objectives` gains a `shared` flag (the class goal counts the
class's contributions together). Functions: the teacher starts a challenge for their class (with all the checks),
ends it, and reads its report; `event_eligible` lets class members of a `class` event take part; the Event Hub's list
and the claim learn the shared goal, the 3-answer rule and the weekly cap. Class challenges never appear in `/admin` →
Events lists of the owner's challenges, but the owner can see them in Player numbers as a count.

## Done when

- Server tests: only a class's teacher starts or ends its challenge; one live per class; the limits; only members
  (parent-approved) see and count; nothing before the start counts; each question once; the class goal's total and
  the 3-answer rule; claims once, until 7 days after; the weekly cap across classes; a student who left can't claim.
- Unit tests: the teacher form, the teacher report, the Event Hub card for both kinds (no classmate names).
- A browser test: a teacher (adult account) makes a class, a student joins (approved by the owner's admin account as
  parent), the teacher starts a class goal, the student answers right in a battle and sees the class total move in
  the Event Hub; the Teacher page and the Event Hub card fit 740 × 360, 640 × 300 and 844 × 390 and pass axe.
- Every existing suite passes.

## Calls I made (the owner can overrule)

1. Ready-for-schools, small and general (no real classes yet).
2. Two kinds: everyone's challenge and class goal.
3. No free text; names and goals written by the game in 7 languages.
4. Subject or topic right answers only (the class's learning), not battles, harvests or lessons.
5. Lengths of 3, 7 or 14 days, starting at once; one live per class; end early but no edits.
6. 100 XP and 50 gold; the class goal pays students with at least 3 right answers towards it.
7. One class challenge reward per student per 7 days across classes.
8. Students see the class total and a count of helpers, never classmates' names or progress.
9. Class quests stay as they are.

## Left to the builder

- Table and function names; how the Event Hub card shows the shared bar.
- The exact wording in each locale.
- Where the form sits on the Teacher page within the phone-fit rules.
