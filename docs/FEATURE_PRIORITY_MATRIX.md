# Feature priority matrix (Phase 0, 5 December 2026)

Written for the owner, to decide what to build first. Each feature is described in [PRODUCT_AUDIT.md](PRODUCT_AUDIT.md)
by its ID:
- section 11 for most features;
- section 9 for R2, live updates;
- section 12 for T1, the tournament, and S1, the island showcase.

The order of work is in [IMPROVEMENT_ROADMAP.md](IMPROVEMENT_ROADMAP.md).

## How the scores work

Each criterion is scored 1–3, and **3 is always better.** For effort, maintenance, security risk, performance and
dependencies, 3 means the cheapest or safest:

| Criterion | 3 means | 1 means |
|---|---|---|
| Edu | Strong learning value | Little learning value |
| Fun | Strong player enjoyment | Little |
| Uniq | Sets EDUVENTURE apart | Common everywhere |
| Effort | S (one session) | L (5 or more sessions) |
| Maint | Little upkeep | Needs content or people every week |
| Safe | Little security or child-safety risk | High risk |
| Perf | No phone cost | A noticeable cost |
| Deps | Needs nothing new | Needs two or more other features first |
| Long | Keeps paying off | A one-off |

**The scores are the author's judgement from the audit, not measurements.** Enablers (P0 work and analytics) are
placed by dependency, not by score: everything else needs them.

## P0: reliability and launch basics (not scored; all required)

| Item | Who | Why |
|---|---|---|
| Decide the draft switch: approve and publish the reviewed lessons, then turn `allow_draft_questions` off | Owner reviews; I switch | 144 unreviewed lessons are live, which breaks a standing rule |
| Real-device test pass (owner's phone plus a second device) | Owner plays; I write the checklist and fix | Phone frame rates, two-phone multiplayer, a live duel, the controls editor, icon and splash, music pause |
| Tell test accounts apart: a separate test project, or marking test accounts | Owner decides (decision #59) | Measuring anything depends on it |
| CAPTCHA on guest sign-up (Cloudflare Turnstile) | Owner makes a key; I wire it in | Decision #14: required before public launch |
| Custom SMTP for sign-up and reset emails | Owner | Built-in email sends only a few an hour |
| Terms of use page; a lawyer's check of the privacy page | I draft; owner arranges the check | A children's service with accounts |
| Check backups, and try a restore | Owner (dashboard); I document | Not verified |
| Security review of every table rule and server function | Me | The brief's section 16, written to `SECURITY_REVIEW.md` |
| A1, minimal: first-party counts in `/admin`, test accounts left out | Me | Every later success measure needs it |

## Scored features

| ID | Feature | Edu | Fun | Uniq | Effort | Maint | Safe | Perf | Deps | Long | Total /27 | Group | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| L2 | Next best activity | 3 | 2 | 2 | 3 | 3 | 3 | 3 | 3 | 3 | **25** | P1 | Build next |
| L1 | Learning summary after each activity | 3 | 2 | 1 | 2 | 3 | 3 | 3 | 3 | 3 | **23** | P1 | Build next |
| D1 | Mission rotation and choice | 2 | 3 | 1 | 2 | 3 | 3 | 3 | 3 | 3 | **23** | P2 | Build next |
| L4 | Knowledge Tree links | 3 | 2 | 2 | 2 | 2 | 3 | 3 | 2 | 3 | **22** | P1 | Build next |
| P2 | Teacher mastery grid and export | 3 | 1 | 2 | 2 | 3 | 2 | 3 | 3 | 3 | **22** | P5 | Build with P1 (same data) |
| E4 | Lost Treasure Expedition (first signature event) | 3 | 3 | 2 | 2 | 2 | 3 | 3 | 2 | 2 | **22** | P2 | After E1 |
| L3 | Duel answers count towards mastery | 2 | 1 | 1 | 3 | 3 | 2 | 3 | 3 | 2 | **20** | P1 | Build next |
| C2 | Co-op boss | 3 | 3 | 3 | 1 | 2 | 2 | 2 | 1 | 3 | **20** | P3 | Soon, after C1 |
| E2 | Community goals with fair contributions | 2 | 3 | 3 | 2 | 2 | 2 | 2 | 1 | 3 | **20** | P2 | With E3 |
| P1 | Parent report: mastery levels per subject | 2 | 1 | 1 | 3 | 3 | 2 | 3 | 2 | 2 | **19** | P5 | Build with L2 (small) |
| C1 | Party (2–4 friends) | 1 | 3 | 2 | 2 | 2 | 2 | 2 | 2 | 3 | **19** | P3 | Soon |
| E3 | Restore the Forgotten Kingdom (second signature event) | 2 | 3 | 3 | 1 | 2 | 2 | 2 | 1 | 3 | **19** | P2 | When analytics show enough players |
| W1 | Small world additions (lore books, pet accessories, decorations) | 1 | 2 | 1 | 3 | 3 | 3 | 2 | 3 | 1 | **19** | P4 | Later |
| E1 | Event framework and Event Hub | 1 | 2 | 2 | 1 | 2 | 2 | 3 | 2 | 3 | **18** | P2 | Enabler for E2–E4 |
| A1 | First-party analytics (full version) | 2 | 1 | 1 | 2 | 2 | 2 | 3 | 2 | 3 | **18** | P0 / P9 | Minimal in Phase 1, the rest later |
| C3 | Co-op Knowledge Dungeon | 3 | 3 | 2 | 1 | 1 | 2 | 2 | 1 | 3 | **18** | P3 | Later |
| R2 | Live updates for chat and duels | 1 | 2 | 1 | 2 | 2 | 2 | 3 | 3 | 2 | **18** | P9 | When players online justify it |
| T1 | Grand Knowledge Tournament | 2 | 2 | 1 | 2 | 2 | 2 | 2 | 1 | 2 | **16** | P2 | Not yet: the arena has no real players |
| S1 | Public island showcase and competitions | 1 | 3 | 2 | 2 | 1 | 1 | 2 | 1 | 2 | **15** | P4 | Not yet: needs moderators |
| C4 | Clans or guilds | 1 | 3 | 1 | 1 | 1 | 1 | 2 | 1 | 3 | **14** | P3 | Not yet: needs moderators and co-op first |

## Notes on the ranking

- **The learning features (L1–L4) score highest** because they reuse data that already exists (`topic_mastery`,
  `due_topics`, the skill trees) and carry little risk.
- **Lost Treasure comes before Restore the Forgotten Kingdom:**
  - it plays the same for 5 players or 5,000, and real player numbers are unknown today (audit section 2);
  - it needs only the event framework, not community goals;
  - every clue is a solved problem.

  Restore needs a scaled community goal (E2), and it's worth more once there are enough players to make the world
  change feel shared.
- **Co-op scores well on value but low on effort and dependencies.** It needs the party, and a real two-device check
  of the room server, first.
- **Clans and the island showcase score lowest on safety and upkeep.** They need people to moderate, not just code.
