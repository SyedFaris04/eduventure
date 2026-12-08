# Phase 6: parties and the co-op boss — design

Written 8 Dec 2026 for the builder of Phase 6 of [the improvement roadmap](../../IMPROVEMENT_ROADMAP.md) (C1 and C2).
The owner chose every point marked **(owner)**; the rest are my calls, listed at the end so the owner can overrule them.

## Intent

Friends who added each other by code can team up: up to four play on the same island, see each other, and fight an
island boss together. Cooperation is the research's strongest social effect (PRODUCT_AUDIT item 11), and a party is the
base of every later co-op feature. Learning stays the point: every hit on the boss is a right answer from one player,
at that player's own level.

## Goals

- **C1, the party:** invite friends, accept or decline, see each other on the same island, "Go to leader", ready-made
  party lines, leave, and come back after a dropped connection.
- **C2, the co-op boss:** a party of 2–4 fights one of the five island bosses. Each player answers their own questions;
  every right answer lowers the shared health. Each player has their own hearts. Rewards follow each player's own right
  answers, so a passive member earns nothing.
- The safety rules already in place (friends, ages, parents' switches, blocks, visibility) hold inside a party.

## Non-goals

- **E2 community goals and E3 Restore the Forgotten Kingdom.** The roadmap builds them only "if the analytics show
  enough active players". On 8 Dec the live project had 0 real players since counting began (5 Dec) and 2 non-test
  accounts active in the last 7 days. They wait.
- **Travelling together** (the leader's boat ride taking everyone) **(owner)**: each member sails on their own;
  "Go to leader" covers the need **(owner)**.
- Typed party chat, speech bubbles over heads, voice.
- Any change to the room server (`server/rooms`) **(owner, approach 1)**.
- Co-op dungeons, clans, parties of strangers, matchmaking.

## Anti-goals (failures even if it works)

- A child in a party with an adult who isn't the child's friend.
- A player who answers nothing getting the boss reward, trophy or story progress.
- A weaker player's mistakes costing their friends the fight **(owner: own hearts)**.
- Co-op paying more than playing alone (two friends farming bosses).
- Fake party members, fake activity, or a fight that hangs forever when phones drop.
- A panel that scrolls the page on a phone held sideways.

## Constraints

- The standing rules in CLAUDE.md: rewards only through `security definer` functions; every database change a
  migration; age rules on the server; nothing reported as working unless it ran; phones sideways (740 × 360,
  640 × 300 and 844 × 390 fit with no page scrolling).
- Seven locales for every new word (en ms es fr ar ja zh).
- The test database is production: tests make test accounts and clean up.
- No room-server change, so the owner has nothing to redeploy.

## Approaches considered

1. **The database runs everything; phones poll** **(owner chose this)**. Parties, invitations, party lines, each
   member's island and the fight live in Supabase functions, like duels (decision #78). The fight screen polls about
   once a second, the party about every 3 seconds. Every rule sits where the server tests check it, and co-op works
   with the room server down (you just don't see each other walk). Cost: a teammate's hit shows up to a second late;
   party lines show in the party bar, not over heads.
2. **Same database rules, the room server pushes changes.** Instant, with speech bubbles, but the room server must
   learn parties and check them with the database, every fix needs the owner's redeploy, and co-op stops when the
   room server is down. Its "nudge to poll now" part can be added later if polling feels slow.
3. **The room server runs the fight.** Dropped: it holds no secret, so the database would recheck everything anyway,
   a crash loses the fight, and it breaks decision #42.

## Design

### The party

**Who can be in one.** The friend rules decide (decision #77): every member must pass `friend_reason` (a known age,
visible, not banned, not an adult guest, an approving parent under 18). Ages can mix, as friends do. **Every member must
be friends with every other member**, and nobody in the party may have blocked anybody else in it. Checked on invite,
on accept, and again on every party poll: a member who stops qualifying (a parent hides them, a ban) is removed.

**Forming one.**
- A player invites a friend from the Friends page (a button beside each friend, next to the duel swords) or from the
  party bar. The first invitation makes a party with the inviter as leader.
- The friend gets a pop-up, like a duel invitation, wherever they are in the game (Home, Friends, Arena, world), and
  accepts or declines. An invitation lasts 2 minutes. At most 20 invitations a day, one waiting per pair.
- Any member may invite (the friendship check is against everyone already in).
- A party holds 2–4 players. A waiting invitation doesn't hold a place: accepting into a full party is refused with
  "This party is full". A player is in one party at a time; accepting while in another party is refused with
  "Leave your party first".
- A party with fewer than 2 members ends.

**Leaving.** "Leave" on the party bar. If the leader leaves, the longest-standing member leads. If a member blocks or
unfriends another member, the one who was blocked or unfriended leaves the party.

**Being on the same island.**
- Each member's current island (one of the five room islands) and the room copy their room client joined are stored
  while they are in a party, and shown only to that party. Anywhere else (My island, the vault, the Academy, Home) the
  member shows as "away". Both are deleted when they leave the party. Today the game keeps only *when* a friend was
  online, never *where*: the privacy page says the party is the one exception.
- A member arriving on the island where the leader is joins the leader's copy, so they see each other. If that copy is
  full (12 visible players), they fall back to the usual next-copy search.
  `shortcut: a full leader copy splits the party, upgrade with a room-server party slot when copies fill up.`
- **"Go to leader"** **(owner)**: one tap sails to the leader's island (the boat ride, arriving at the jetty), not to
  the leader's spot. Disabled when the leader is "away" ("Aina is somewhere you can't follow") or during a battle.

**The party bar** (in the world HUD; compact on phones, tap to open):
```
[🙂 Aina ★] [🙂 Hafiz · Science Island] [🙂 Mei · offline]   [Go to leader] [Leave]
```
Each member: portrait, name, leader star, island or "away", and "offline" when they haven't polled for 30 seconds.

**Party lines.** Eight ready-made lines, stored as keys and shown in each reader's language: "Ready!", "Come to the
boss", "Wait for me", "On my way", "Good job!", "Thanks!", "One more?", "Bye!". A new line shows briefly on the bar;
the open bar shows the last five. No typed text. Who can use them follows `chat_level`: a member whose level is `none`
(a parent's chat or friend-chat switch off, or `friend_reason` failing) can't send them and doesn't see them. One line
every 3 seconds, 200 a day; lines are deleted after a day by the daily cleanup job (decision #86). The world's six
emotes keep working through the room server as now.

**Dropping out.** A member whose phone stops polling shows "offline" after 30 seconds and keeps their place for 5
minutes; coming back within that time needs nothing. After 5 minutes they are removed (leadership passes on).

### The co-op boss

**Starting.**
- At an island's boss, a party leader with at least one online member on the same island sees "Fight together"
  beside the usual fight. It opens a forming fight with the leader in it.
- Members on that island get a "Join the fight" pop-up for 30 seconds (a member in a monster battle sees it when the
  battle ends, if the window is still open). Joining checks what a solo fight checks: the island-boss level gate
  (level 5; Greenhaven's Guardian is open to all), the parent's daily play limit, and no other boss fight in progress.
  A solo boss fight can't start while the player is in a co-op fight, and the other way round.
- The leader sees who joined and taps "Start", or the fight starts by itself after 30 seconds. If nobody joined, the
  leader is told so and can fight alone or cancel.

**The fight.**
- The solo boss's four rounds: Warm-up, Harder, Challenge, Final, with the same subjects per round.
- Each fighter gets their own questions from `pick_boss_question` at their own level, with the solo rules: 1.5 seconds
  before an answer counts, Second Chance and fifty-fifty as unlocked, and the explanation after a wrong answer.
- Every right answer, from anyone, is one hit. A round needs **2 hits for each fighter still in when the round
  begins**, and never fewer than 3 (the solo number): 4 to 8 with everyone in, so nobody answers more than in a solo
  fight (12 right answers). When fighters drop out, the later rounds shrink, so the ones left can still finish. After
  round 4 the boss is beaten.
- Two right answers at the same moment both count and the round advances once (the fight row is locked per answer).
  A fighter mid-question when the round changes keeps that question; its hit counts in the new round.
- **Own hearts (owner):** each fighter has 3. Whoever loses all 3 is out: they keep their right answers (see rewards)
  and can still send emotes. The team loses when every fighter is out or gone.
- The fight screen polls about once a second and shows the boss's health, each fighter's hearts and right answers, and
  a short feed ("Hafiz hit the boss!"). Emotes inside the fight go through the database with the room's rules (the six
  emotes, `can_emote`, one every 2 seconds).

**On a sideways phone**, the solo boss's layout:
```
┌ Abacus Titan ███████░░░ ┬ Question 4 · Harder ──────────┐
│ You    ♥♥♥  5 right     │  What is 3/4 of 12?           │
│ Hafiz  ♥♥·  3 right     │  ( ) 8   ( ) 9   ( ) 6        │
│ Mei    out  1 right     │                    [Answer]   │
│ "Hafiz hit the boss!"   │                               │
└ [Leave fight]           ┴───────────────────────────────┘
```

**Dropping out and leaving.**
- A fighter whose phone stops polling for 60 seconds is out, keeping their right answers. Coming back within 60
  seconds reopens the fight on the same question.
- If no fighter has polled for 90 seconds, the fight ends with no result and nobody is paid (as a duel does).
- "Leave fight" makes that fighter out; it never ends the fight for the others. Leaving the party during a fight
  leaves the fight.

**Rewards.** The solo boss pays only for a win: 150 XP and 80 gold, the first win of the day per boss
(REWARD_ECONOMY). There is no pay per answer. The co-op fight follows that, by each fighter's own right answers:
- A fighter with **at least 3 right answers** in a won fight gets the win: the boss reward scaled by their share,
  `min(1, right / 8)` (8 right is a full share: 2 per round), rounded. The daily limit is shared with the solo
  fight: one boss reward per boss per day, solo or co-op.
- Their win is recorded where a solo win is, so story steps, the boss achievements (Boss Slayer, Knowledge Champion),
  the boss trophy for My island and the museum count it with no changes.
- A new achievement, **"Better together"**: a first co-op win (with at least 3 right answers).
- Under 3 right answers, or a lost or abandoned fight: nothing paid and no win. Every answer still counts as practice
  (missions, mastery), as in the solo fight.
- This makes "out keeps what they earned" concrete: a fighter knocked out with 5 right still gets a 5/8 share if the
  team goes on to win.

### Server

New tables reached only through `security definer` functions (no client grants), and functions for: inviting,
answering an invitation, leaving, the party poll (members, places, lines, invitations, a forming or active fight; it
also records the caller's last poll and island), saying a line, starting, joining and leaving a fight, answering in a
fight, the fifty-fifty, a fight emote, and the fight poll (which also moves the fight on: 60-second outs, the 90-second
end). The play-limit trigger applies to joining a fight. `admin_stats` gains co-op numbers for the roadmap's measure:
fights started, won, lost and abandoned, and right answers per fighter.

### Client

The party bar and its invitation and join pop-ups; a party button on the Friends page; "Fight together" in the boss
panel; the co-op fight screen reusing the solo boss's question card, helpers and explanation; the room client joining
the leader's copy. New words in all seven locales; the privacy page's line about the party.

## Done when

- Server tests cover: the friend checks (every pair, blocks, `friend_reason`, a member who stops qualifying), size 4,
  one party, invitation expiry and limits, leader handover; party lines and `chat_level` (an under-13 with chat off
  can't send or see them); the fight's shared hits, round sizing, own hearts, team loss, two right answers at once,
  60-second outs, the 90-second end, the reward share and the 3-right rule, the shared daily limit, the win recorded
  for story and achievements only for qualifying fighters, the level gate and the play limit.
- A two-device browser test (the local room server, like `multiplayer.spec.ts`): two friends form a party, see each
  other on the same island, use "Go to leader" and a party line, fight a boss together (one player's hit shows on the
  other's screen), one closes their page and comes back within 60 seconds, and a fighter who answers fewer than 3
  right gets no reward.
- The party bar, the invitation and join pop-ups and the co-op fight fit 740 × 360, 640 × 300 and 844 × 390 without
  page scrolling, and pass axe with no serious problems.
- A real two-phone test by the owner, from written steps. It is reported as passed only after the owner runs it.
- Every existing suite passes.

## Calls I made (the owner can overrule)

1. Every member must be friends with every other member (not only with the leader), so no child meets an adult
   stranger through a mutual friend.
2. Blocking or unfriending a party member removes the one who was blocked or unfriended.
3. The rewards: the solo boss pays only per win, so "XP and gold from your own right answers" became the win reward
   scaled by right answers (full at 8), with at least 3 right to count.
4. Leaving a fight counts as being out (the share is kept).
5. "Better together" achievement for a first co-op win.
6. Eight party lines; no typed text; lines kept one day.
7. Offline after 30 seconds without a poll; removed from the party after 5 minutes.
8. The island is stored only while in a party, only for the five room islands, and shown only to the party.
9. A 30-second join window; the fight starts on "Start" or at 30 seconds; alone if nobody joined.
10. Invitations last 2 minutes, 20 a day; any member can invite.
11. A full leader copy splits the party (shortcut, upgrade later).
12. E2 and E3 are not built this phase (0 real players).
13. Co-op numbers in `/admin`.
14. A round's size is set when it begins, from the fighters still in (at least 3), instead of once at the start, so a
    team that loses members can still win; the floor of 3 stops a "co-op" fight from being easier than a solo one.
15. The join pop-up waits until a monster battle ends; a full party refuses new members; solo and co-op boss fights
    can't overlap.

## Left to the builder

- Table shapes, and whether fighters reuse `boss_runs` rows (a won row per qualifying fighter is the simplest way to
  meet "recorded where a solo win is") or have their own table.
- The party bar's place in the HUD on each screen size, within the fit tests.
- How the two-device test makes two players who may have friends (adult guests can't, decision #77).
- The exact wording in each locale.
