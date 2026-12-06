# Reward economy review (30 Nov 2026)

The brief's part 12. Figures were read from the live database on 30 Nov; every reward is worked out on the server.

## Where XP and gold come from

| Source | XP | Gold | Limit |
|---|---|---|---|
| A right answer in battle | 5 × difficulty (10–15 at the usual 2–3) | 2 × difficulty | A repeated question pays nothing (farming check) |
| Defeating a monster | 20–55 | 8–22 | — |
| A typical battle (about 3 right answers) | about 50–100 | about 20–40 | — |
| A boss | 150 | 80 | The first win of the day per boss |
| A lesson | about 25 | about 10 | Once per lesson |
| Daily missions (3) | about 75–80 | about 37–42 | Per day |
| Weekly missions (3, with the new story one) | 300 | 150 | Per week |
| The story (25 quests) | 1,630 in all | 1,240 in all | Once |
| Treasure chests (15) | 150 in all | 300 in all | Once each |
| The gold mine on My island (decision #76, added later the same day) | — | 4–12 an hour | Stops at 40–160 until collected |

## What XP and gold are for

**Levels:**

| Level | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 10 | 12 |
|---|---|---|---|---|---|---|---|---|---|
| XP needed | 100 | 390 | 910 | 1,710 | 2,830 | 4,300 | 6,150 | 11,110 | 17,920 |

Levels open helpers (level 3, 8), the pet (2, 5, 10), island bosses (5), rare items (5) and epic items (10).

**Gold buys:**
- **Common items:** 50–150 gold (9 items).
- **Rare items:** 300–600 gold (6 items, from level 5).
- **Epic items:** 900–2,200 gold (4 items, from level 10).
- **Pet evolution fees:** 50 and 150 gold.

Island building and crafting cost harvested materials, not gold. The production buildings (decision #76) cost
150–400 gold to build and up to 1,300 gold an upgrade.

## Findings

1. **No inflation.** A session of about 10 battles earns about 300 gold:
   - a common item every session;
   - a rare one every two sessions;
   - an epic one about every six sessions, behind level 10.
   The whole story pays 1,240 gold, about two rare items, so finishing it doesn't flood the shop.
2. **Pace into the island bosses.** Raja Rafflesia (chapter two) needs level 5 (1,710 XP). A player who plays straight
   through chapter one and chapter two to that point earns about 1,300–1,400 XP:
   - quests, about 430;
   - the ten required wins, about 750;
   - the Greenhaven Guardian, 150.
   That leaves about 4–6 battles, or a day of missions, short. That's a gentle step, not a wall. **Watch it:** if
   players stall there, lower the island-boss gate to level 4 (910 XP). That's one `level_unlocks` row, its client
   copy, and the "level 5" line in four boss conversations.
3. **Farming is closed.** A repeated question pays nothing, bosses pay once a day, quests and chests once, and
   missions once a period.
4. **No second currency.** The brief's "Knowledge Crystals" would duplicate the harvested crystal material, and
   "achievement tokens" would turn badges into something to grind (#63). Gold, festival tokens and materials each
   already have one clear purpose. Decision #72.
5. **No payments exist,** so nothing is pay-to-win and learning never depends on money.

## Recommendations

- **Keep the numbers as they are,** and check the level-5 step once real players arrive. Look at how many reach
  chapter two's boss step below level 5, and for how long.
- **Add any new reward through the server,** with a once-only or per-period limit like the ones above.
