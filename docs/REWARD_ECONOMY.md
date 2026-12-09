# Reward economy

Written for the owner. Where XP, gold and other rewards come from, what they buy, and the limits that stop farming.
Every reward is worked out on the server. Figures were read from the live database on 6 Dec 2026 (Phase 3). This
replaces the review of 30 Nov 2026; its findings still hold, and what changed since is marked.

## Where XP and gold come from

| Source | XP | Gold | Limit |
|---|---|---|---|
| A right answer in battle | 5 × difficulty (10–15 at the usual 2–3) | 2 × difficulty | A repeated question pays nothing (farming check) |
| Defeating a monster | 20–55 | 8–22 | — |
| A typical battle (about 3 right answers) | about 50–100 | about 20–40 | — |
| A boss | 150 | 80 | The first win of the day per boss |
| A class challenge | 100 | 50 | One class challenge reward per student per 7 days (a class goal pays students with at least 3 right answers towards it) |
| An explorer's notebook | 0 | 0 | Items only: page 3's pet charm and the finished book's museum keepsake, once each |
| A team boss fight (won) | up to 150 | up to 80 | Your share: `min(1, right answers / 8)`, only from 3 right answers; shares the boss's daily limit |
| A lesson | 25 | 10 | Once per lesson; replays pay nothing (they still count for missions) |
| **Daily missions (3, chosen per player)** | **75–80** | **37–39** | Each once per day |
| The Returning revision mission (while topics are due) | 30 | 15 | Once per day |
| **Weekly missions (3, chosen per player)** | **290–320** | **145–160** | Each once per week |
| The story (25 quests) | 1,630 in all | 1,240 in all | Once |
| Treasure chests (15) | 150 in all | 300 in all | Once each |
| The gold mine on My island | — | 4–12 an hour | Stops at 40–160 until collected |
| Duel answers | 0 | 0 | Practice only (decision #91) |

**Changed in Phase 3 (decision #92):** the period's three missions are now chosen for each player from a pool: one
learning, one recent and one new.
- **Daily:** every mission pays 25 XP and 12 gold, except "Answer 10 questions correctly" (30 / 15). A day still pays
  75–80 XP and 37–39 gold; the old fixed three paid 75 / 37. The subject mission went from 20 / 10 to 25 / 12 to
  match the others.
- **Weekly:**

| Weekly mission | XP / gold |
|---|---|
| Answer 50 right, or 25 right in a subject | 120 / 60 |
| Defeat 12 monsters, or 8 on one island | 100 / 50 |
| Finish 5 lessons | 100 / 50 |
| Harvest 25 times | 90 / 45 |
| Finish 3 story quests | 80 / 40 |

  A week's three pay 120 plus two different activity missions (80–100 each), so 290–320 XP. The old fixed three paid 300.

**Festival missions** pay festival tokens as well as a little XP and gold. For example, Chinese New Year:
- the daily one: 10 XP, 5 gold and 2 tokens;
- the festival-long ones: 40–60 XP and 8–10 tokens each.

Tokens buy only festival items.

## What XP and gold are for

**Levels:**

| Level | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 10 | 12 |
|---|---|---|---|---|---|---|---|---|---|
| XP needed | 100 | 390 | 910 | 1,710 | 2,830 | 4,300 | 6,150 | 11,110 | 17,920 |

Levels open:
- the pet's egg (2);
- the helpers (3 and 8);
- the production buildings (2–5);
- island bosses (5);
- rare shop items (5);
- epic items (10);
- island decorations along the way.

**Gold buys:**
- **Common items:** 50–150 gold (9 items).
- **Rare items:** 300–600 gold (6 items, from level 5).
- **Epic items:** 900–2,200 gold (4 items, from level 10).
- **Pet evolution fees:** 50 and 150 gold.
- **Production buildings:** 150–400 gold to build, 200–1,300 gold an upgrade (plus wood and stone).

Festival items cost tokens, not gold, and crafted items cost harvested materials.

## Findings

1. **No inflation.** A session of about 10 battles still earns about 300 gold:
   - a common item every session;
   - a rare one every two sessions;
   - an epic one about every six sessions, behind level 10.

   Phase 3 keeps missions at the same daily and weekly totals, so choosing missions adds no gold.
2. **The level-5 step** is unchanged. Raja Rafflesia (chapter two) needs level 5 (1,710 XP). A player who plays
   straight through arrives about 4–6 battles, or a day of missions, short. It's a gentle step. **Watch it** once real
   players arrive: if they stall there, lower the island-boss gate to level 4.
3. **Farming is closed:**
   - a repeated question pays nothing;
   - bosses pay once a day;
   - quests and chests pay once;
   - each mission pays once a period;
   - a swapped mission can't be swapped back or offered again that day;
   - duel answers pay nothing.
4. **No second currency.** Gold, festival tokens and materials each have one clear purpose (decision #72).
5. **No payments exist,** so nothing is pay-to-win and learning never depends on money.

## Healthy engagement (checked 6 Dec 2026)

The research's rules for streaks and daily goals ([research](research/learning-game-engagement-features.md), item 5),
checked against the game's text:

| Rule | Where it stands |
|---|---|
| No loss message or loss animation | Met. A broken streak shows "You learned on n days this month — start a new streak today!", never a zero or a loss. Missions say "Today" and "This week"; an unfinished one just goes. |
| Shields apply by themselves and are never sold | Met. A rest day, then a shield (one earned per 7 days played), cover a missed day automatically. No shield is in the shop (decision #30). |
| Players can switch the streak number off | Met. "Show only this week" swaps the number for week dots, and "Show my streak number" brings it back. |
| A weekly view for under-13s | Met. Under-13s see the week dots by default. |
| No countdown timers | Met. Missions show no time left. Festival missions show the date they end, not a countdown. |

No text needed changing.

## Recommendations

- **Keep the numbers as they are,** and check the level-5 step once real players arrive.
- **Watch the new mission numbers in `/admin`:** "Missions done" per day, and "Kinds of activity per player this
  week". If few players finish the "new" mission, look at the swap first.
- **Add any new reward through the server,** with a once-only or per-period limit like the ones above.
