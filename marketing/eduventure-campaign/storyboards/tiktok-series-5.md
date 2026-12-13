# TikTok series 5: videos 31–40 (December 2026)

The owner's fifth brief (13 Dec 2026), "EDUVENTURE — Video generation prompts 31–40": ten 9:16 videos (1080 × 1920,
30 fps, 30–45 s). The brief is in English; the owner asked for Malay with a Malay voice-over, as for videos 5–30, so
every word on screen and the voice (Edge TTS, `ms-MY-OsmanNeural`) are Malaysian Malay.

**How the series follows the brief and the project's rules**
- "Real logo, real characters, real UI, real footage": every gameplay shot is the real game in its Malay interface,
  recorded from a local dev server connected to the live Supabase project and room server. No AI-generated picture
  or video is used. Source: `source/recording/tt-v31-hana.capture.ts` (one run, 13 Dec 2026).
- "Same character design throughout": one hero, **Hana** (pink bob, purple outfit), is in every gameplay shot of the
  series, from her first battles to her finished island. She never changes clothes. Her friend is **Ravi**.
  Exceptions, each plainly another kind of footage: video 39's "before" clip (21 Nov 2026, labelled SEBELUM) and
  the live website (video 39).
- Video 33 "real weather only": the weather is the game's own per-island cycle (Greenhaven: clear, leaves, clear,
  rain; a change every 6 minutes). For the clear → rain match cut the recording forces the next state with the
  game's `?weather=` switch at the same spot, with the same camera move; the game fades it in over 3 s as it does
  on its own. The rain sound is an original ambience made for this series (`assets/audio/sfx/rain.ogg`).
- Video 34 "genuine chronological progression": one island, built by Hana in one session, in order: empty → a
  pondok and a stone path → the lumber camp (level 1, 150 gold) → 2 wood collected after 20 real minutes → the camp
  upgraded to level 2 (200 gold + 20 stone) → flowers, bushes, palms and lamps → a wau stand, a congkak table, a
  rambutan tree and the Guardian trophy (won in video 36's boss fight). Every item cost her real materials or gold
  from her own battles and gathering; nothing was granted. The four "PERINGKAT" stills are the same spot at each
  stage (the camera follows Hana, so stages 3–4 sit a little to one side of 1–2). A kampung house was tried last
  but didn't fit at the island's edge, so it isn't in the video and isn't claimed. Level 2 adds only one log to
  the camp's pile, hard to see on camera, so the upgrade is shown as the game reports it: "Dinaik taraf ke tahap
  2!", 6 → 8 wood an hour.
- Video 35 "verified questions; don't claim all four subjects if not implemented": the four rounds are real
  questions from Hana's battles, checked against `content/questions`. General knowledge exists in the bank but is not
  offered to a lower-secondary player, so it was not filmed: round 4 is a **bonus science question** instead, and
  the voice says "matematik, sains, bahasa Inggeris, dan satu soalan bonus".
- Video 36 "no real people's information or codes": the friend codes on screen are the two test accounts' and are
  blurred in the edit (`HideCodes`); the typed code is blurred too.
- Video 38 "no tournament or prize claims; Elo or leaderboard only if implemented": the duel is a **friend duel**
  (3 lives each, first right answer takes a life; it changes no rating). The Arena screen is shown as it is: a
  title (Biasa), weekly points, and an empty weekly leaderboard ("Belum ada pertarungan arena minggu ini"). No
  prize, tournament or rank number is claimed.
- Video 39 "clearly state open / beta / testers; no false early access": the voice and a label say it is open to
  everyone, free, and still being built ("terbuka kepada semua, percuma, dan masih dibangunkan"). The feedback form
  is filled in on camera but never sent.
- Video 40 "browser plus Android": the phone shot is the same web build in a phone-sized browser window (844 × 390,
  touch on, held sideways), not a screen recording from a physical Android phone (this machine has no Android SDK or
  emulator). The Android app is the same build inside Capacitor. The frames around both are drawn.
- Quality checklist: no player counts, testimonials, ratings, awards, prizes or statistics. Video 35 doesn't score
  the viewer: it asks them to comment.
- Not shown, because they aren't built: clans, trading, tournaments.
- Players on camera are test accounts only: Hana and Ravi (15, approved by the owner's admin account as their parent
  so they could be friends; the link was removed after the run).

## What each claim rests on

| On screen | The real feature | Footage |
|---|---|---|
| Battles answered by questions | Each monster asks questions from the player's subjects; a wrong answer shows "Belum tepat", the right answer and "Kenapa tidak?" | `tt-v35-battle-1` … `-6` |
| Round 1, maths | `lsec-math-050`: "True or false: −5 is greater than −2." Answer: Salah | `tt-v35-battle-1` (held 7.2 s) |
| Round 2, science | `lsec-sci-004`: "Which gas do plants release during photosynthesis?" Answer: B, Oxygen | `tt-v35-battle-5` (held 13.4 s) |
| Round 3, English | `lsec-lang-002`: "Kuala Lumpur is ___ than Ipoh." Answer: C, bigger | `tt-v35-battle-2` (held 13.1 s) |
| Round 4, bonus | `lsec-sci-018`: "A current of 2 A flows through a 6 Ω resistor…" Answer: 12 V | `tt-v35-battle-4` (held 2.2 s) |
| Questions are "in review" | All four are `in_review` in the content files and are served because draft questions are switched on (`allow_draft_questions`). The owner approves them in `/admin` before posting video 35 | — |
| A wrong answer explained (video 37) | `lsec-sci-031`: "What is the main job of white blood cells?" Hana picks B on purpose; the game shows "Belum tepat", "Jawapannya ialah Fighting infection" and "Kenapa tidak?" | `tt-v35-battle-6` (14.4 s) |
| Butterflies over flowers, drifting leaves | `livelyMotion.butterflyHomes` (over flower tiles); the leaves weather state | `tt-v37-butterflies`, `tt-v33-leaves` |
| Clear → rain, the same place | The per-island weather cycle, forced with `?weather=` at one spot | `tt-v33-clear`/`-rain`, `tt-v37-clear`/`-rain` |
| Waving, cheering, clapping | The emote bar | `tt-v37-emote` |
| My island, the lumber camp | Level 1 costs 150 gold and makes 6 wood an hour; level 2 costs 200 gold + 20 stone and makes 8; "Kutip" collects | `tt-v34-*` |
| Friends by code | Codes are shown face to face ("Tunjukkan kod ini kepada kawan secara bersemuka"); a request, then accept | `tt-v36-code`, `-add`, `-accept` |
| A party, the Guardian together | "Lawan bersama" with a party; the co-op Guardian ends with "Penjaga tunduk!" and the "Lebih Baik Bersama" achievement | `tt-v36-boss` |
| Friend duel | Hana against Ravi, 4 rounds (maths, programming, science, science); Hana wins with 2 lives left | `tt-v38-duel-a` (Hana's screen), `-b` (Ravi's) |
| Arena | Title, weekly points, empty weekly leaderboard | `tt-v38-arena` |
| Journal | "Pencapaian": 3 of 32 earned (e.g. "Pemburu Harta") | `tt-v32-journal` |
| Feedback | Home → "Hantar maklum balas" (on phones under "Lagi") | `tt-v39-home`, `tt-v39-feedback` |
| Computer and phone | The same hero in a 1280 × 720 window and in a phone-sized window held sideways | `tt-v40-desktop`, `tt-v40-phone` |
| Then and now | A 21 Nov 2026 battle against Hana's 13 Dec 2026 one | `game-battle-1`, `tt-v35-battle-1` |

## The videos

Frames at 30 fps; times in seconds. Compositions: `source/compositions/TikTokSeries5.tsx`; on-screen words: `TT5` in
`source/tiktok/copy.ts`; voice: `source/voiceover/tt5.json`. Each ends on the end card with its own lines.

**31 Pilih pengembaraan anda** (38 s, Fairy Adventure)
| Time | Picture | On screen | Voice |
|---|---|---|---|
| 0–5 | Push-in over Greenhaven; three flash cuts (battle, island, friends) | SETIAP PENGEMBARA ADA KISAH TERSENDIRI. | — |
| 5–12 | Battle, victory | YANG SUKA BELAJAR. | Ada yang suka belajar. |
| 12–19 | Her island, collecting wood | YANG SUKA MEMBINA. | Ada yang suka membina. |
| 19–26 | Walking; meeting Ravi | YANG SUKA MENEROKA. | Ada pula yang cuma mahu meneroka. |
| 26–34 | Montage, then the reveal | SATU DUNIA. PELBAGAI CARA BERMAIN. | Apa pun rupa pengembaraan anda… Pilih EDUVENTURE. |
| 34–38 | End card | APAKAH KISAH ANDA? · TEMUI EDUVENTURE | |

**32 5 perkara untuk pengembara baharu** (44 s, Plains Stage)
| Time | Picture | On screen | Voice |
|---|---|---|---|
| 0–4 | Push-in, a big 5 | BARU DALAM EDUVENTURE? · KETAHUI 5 PERKARA INI DULU! | Baru dalam EDUVENTURE?… |
| 4–11 | Walking, leaves | 01 — TEROKA DUNIA ANDA. · W A S D, ANAK PANAH ATAU KETIK | Satu… |
| 11–18 | Two battle questions | 02 — SAHUT CABARAN PEMBELAJARAN. | Dua… |
| 18–25 | Her island, collecting wood | 03 — BANGUNKAN PULAU ANDA. | Tiga… |
| 25–32 | Battle report; the journal | 04 — TERUS MAJU. · JURNAL · PENCAPAIAN | Empat… |
| 32–38 | Friend accepted (code blurred); meeting Ravi | 05 — TEROKA BERSAMA. · TAMBAH KAWAN DENGAN KOD | Lima… |
| 38–44 | Reveal; end card | KINI ANDA SUDAH SEDIA. | Lima perkara untuk bermula… |

**33 Lihat dunia menjadi hidup** (33 s, Apple Cider): clear aerial (0–6), butterflies and leaves (6–13), clear →
rain match cut with the rain ambience (13–21, label TEMPAT YANG SAMA · CERAH → HUJAN), walk and reveal (21–29), end
card (29–33).

**34 Dari pulau kosong ke kerajaan anda** (38 s, Town Theme): the empty island (0–6, PULAU SAYA · MASIH KOSONG);
the pondok and path, the lumber camp (6–13); collecting wood, the upgrade panel (NAIK TARAF · TAHAP 1 → 2), the camp
(13–21); four
stills of the same view, PERINGKAT 1–4 (21–29); the finished island (29–34); end card (34–38).

**35 Subjek apa yang anda paling hebat?** (38 s, Plains Stage): subject board (0–5); four rounds of 200 frames each
(5–32): the question held still with a 3-second countdown, then the clip plays on as Hana answers and the game
marks it ("Betul!"), with the answer and the reason as labels; "PUSINGAN MANA ANDA MENANG?" (32–34); end card.

**36 Bawa kawan anda dalam pengembaraan** (37 s, Apple Cider): Greenhaven from above (0–6); friend code, typed,
accepted, codes blurred (6–13); meeting and walking together (13–21); the party choice, a co-op question, "Penjaga
tunduk!" with "Lebih Baik Bersama" (21–29); waving (29–33); end card.

**37 Butiran yang mungkin anda terlepas** (37 s, Fairy Adventure): butterflies held (0–4); environment (4–10);
walk, emotes, a monster defeated (10–16); clear → rain (16–22); collecting, upgrading, a wrong answer explained
(22–29); four quick details (29–33); end card.

**38 Pertarungan ilmu** (40 s, Plains Stage): title (0–6); Hana's and Ravi's screens side by side, DUEL KAWAN · 3
NYAWA SEORANG (6–13); six quick cuts between the two screens (13–22); the last round and "Anda menang!" / "Hana
menang!" (22–30); the Arena (30–36); end card.

**39 Jemputan komuniti EDUVENTURE** (38 s, Town Theme): Greenhaven (0–6); walking, a battle, a report (6–14);
meeting, a friend, the party choice (14–22); 21 Nov → 13 Dec before/after, TERBUKA KEPADA SEMUA · PERCUMA, then
MASIH DIBANGUNKAN (22–29); the website, the feedback form (29–34); end card (CUBA. TEROKA. KONGSI PENDAPAT. · LAMAN
UTAMA → HANTAR MAKLUM BALAS).

**40 Era baharu permainan pendidikan** (45 s, Fairy Adventure): aerial (0–6); walk, rain (6–12); four questions in
four subjects (12–18); report, journal, the finished island (18–25); friends, the boss, the duel (25–32); computer
and phone (32–37); logo and end card (37–45).
