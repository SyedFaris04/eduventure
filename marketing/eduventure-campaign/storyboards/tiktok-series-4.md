# TikTok series 4: videos 21–30 (December 2026)

The owner's fourth brief (13 Dec 2026), "EDUVENTURE — Video prompts 21–30": ten 9:16 videos (1080 × 1920, 30 fps,
25–40 s). The brief is written in English; the owner asked for Malay with a Malay voice-over, as for videos 5–20, so
every word on screen and the voice are Malaysian Malay.

**How the series follows the brief and the project's rules**
- "Use the real logo, real character designs and real UI" and "do not invent mechanics": every gameplay shot is the
  real game in its Malay interface, recorded from a local dev server connected to the live Supabase project and room
  server. No AI-generated picture or video is used.
- "Do not change character appearances between shots": one hero, **Sofea**, is in every gameplay shot of the series,
  from her sign-up (video 29) to an ordinary day (video 24). She never changes clothes or wears a reward (the first
  quest's Leaf Crown stays in her bag). Source: `source/recording/tt-v21-hero.capture.ts`.
- Older clips with other players' characters (the series 2 aerial of Greenhaven) are not used. Exceptions, each one
  plainly another kind of footage: video 23's duel (two other test players, Aina and Hafiz,
  filmed for video 13: only their question panel is on screen), video 26's "before" clips (21 Nov 2026, labelled
  SEBELUM), and the live website (video 29).
- Video 24 "do not imply a daily login or scheduled quest system": the voice says "an ordinary day" and shows one
  session in order (open the game, walk, two battles, sail to her island, collect wood, a friend comes by). No
  calendar, no "come back tomorrow", no streak.
- Video 26 "do not fabricate development history or claim that a team exists": it shows the real plan
  (`docs/ROADMAP.md`, first commit 16 Nov 2026, phases 0–4 copied as written), real code (`src/game/levels.ts`, as
  written), the real test run (`npm test` on 13 Dec 2026: 176 test files, 898 tests passed, 1 skipped) and the commit
  count that day (469, merges included, before this series' own commit). It never says "we", "team" or "studio", and shows no credentials.
- Video 27 "do not claim cross-device save synchronisation unless tested": it says only that the game runs on a
  computer and on an Android phone. It doesn't say the progress follows you between them. (It does, as the account
  is on the server, and the recording signs the same hero in on both, but no claim is made.)
- **Phone footage**: video 27's and 30's phone shots are the same web build in a phone-sized browser window
  (844 × 390, touch on, held sideways), not a screen recording from a physical Android phone. The Android app is the
  same build inside Capacitor (decision #46: landscape only). The frame around it is drawn.
- Quality checklist: no player counts, no testimonials, no ratings, no awards, no claims about safety or sync.
  Video 23 doesn't pretend to score the viewer: it asks them to comment.
- Not shown, because they aren't built: clans, trading, a day–night cycle.
- Players on camera are test accounts only: Sofea and Danial (15, approved by the owner's admin account as their
  parent so they could be friends; the link was removed after), and video 23's Aina and Hafiz (from series 3).

## What each claim rests on

| On screen | The real feature | Footage |
|---|---|---|
| The website, "Main percuma", loading, welcome, sign-up | The live GitHub Pages site and the game's first-run flow (decision #46) | `tt-site-play`, `tt-v29-start`, `tt-v29-signup` |
| The creator, "all free" | The character creator ("Semua di sini percuma"): random looks, the turn button, a typed name | `tt-v29-creator` |
| W A S D or the arrow keys | The game's first tip in the world ("Berjalan dengan W A S D atau kekunci anak panah…") | `tt-v29-world` |
| The first quest | Tok Rowan's first story quest: talk, calm a monster, report back; 30 XP, 20 gold, the Leaf Crown | `tt-v29-quest`, `tt-v29-battle`, `tt-v29-report`, `tt-v29-reward` |
| Battles in several subjects; a wrong answer explained | Each battle asks questions from the player's subjects (Sains, Matematik); a wrong answer shows "Belum tepat", the right answer and "Kenapa tidak?" | `tt-v24-battle-1`, `tt-v24-battle-2` |
| Level up | The battle report: "Naik tahap! Anda kini di tahap 3" | `tt-v24-battle-1` |
| Sailing to her island, the lumber camp | My island: the boat from Greenhaven; the lumber camp (level 2, 150 gold) makes 6 wood an hour; "Kutip" collects it | `tt-v24-sail`, `tt-v24-island`, `tt-v24-collect` |
| A friend comes by | Two signed-in players (Sofea, Danial) in Greenhaven through the room server, waving with the game's emotes | `tt-v24-meet` |
| A real question, 5 seconds, the answer | Question `lsec-sci-015` (`content/questions/batch-02.json`, science): "Which of these is a chemical change?"; answer B, "Paper burning", with the game's own explanation. Shown as the game shows it, in English; the countdown is a pause added in the edit. Still "in review": served because draft questions are switched on (`allow_draft_questions`) | `tt-v13-duel-b` (held), `tt-v13-duel-a` |
| Computer and phone | The same hero in a 1280 × 720 window (keyboard) and in a phone-sized window held sideways (the touch joystick; a circle shows the finger) | `tt-v27-desktop`, `tt-v27-phone` |
| Then and now | 21 Nov 2026 recordings against Sofea's 13 Dec 2026 ones | `game-battle-1`, `lab-kampung` |

## The videos

Frames at 30 fps; times in seconds. Compositions: `source/compositions/TikTokSeries4.tsx`; on-screen words: `TT4` in
`source/tiktok/copy.ts`; voice: `source/voiceover/tt4.json`. Each ends on the end card with its own lines.

**21 Apa yang akan anda temui hari ini?** (33 s, Fairy Adventure)
| Time | Picture | On screen |
|---|---|---|
| 0–5 | Black, one glowing particle; the light opens onto Greenhaven from high above Sofea, pulling back | ADA DUNIA YANG MENANTI UNTUK DITEMUI. |
| 5–11 | Sofea walks to the bridge; then across the fields | TEROKA TEMPAT BAHARU. |
| 11–19 | Three flashes: a battle, her island, her friend waving | PELAJARI / BINA / TEMUI SESUATU. |
| 19–28 | The camera pulls away from Sofea over the village | DAN INI BARU PERMULAAN. |
| 28–33 | End card | APA YANG AKAN ANDA TEMUI HARI INI? |

**22 30 saat dalam EDUVENTURE** (exactly 30 s, Plains Stage; a cut every 1–1.5 s)
| Time | Picture | On screen |
|---|---|---|
| 0–3 | Sofea close, then walking | 30 SAAT DALAM EDUVENTURE. |
| 3–8 | Fields, Sofea close, the boat, the bridge | TEROKA DUNIA ANDA. |
| 8–13 | Three battles (science, maths), a victory | JADIKAN ILMU SATU PENGEMBARAAN. |
| 13–18 | Arriving at her island, the island, collecting wood | BINA PERJALANAN ANDA SENDIRI. |
| 18–23 | Danial and Sofea wave | MAIN BERSAMA. |
| 23–27.7 | Quest complete, level up, the camera pulls away | TERUS BERKEMBANG. |
| 27.7–30 | End card | INILAH EDUVENTURE. |

**23 Boleh anda jawab?** (30 s, Plains Stage)
| Time | Picture | On screen |
|---|---|---|
| 0–11 | The duel's round 3, held still: "Which of these is a chemical change?" A–D | BERHENTI SKROL! / BOLEH ANDA JAWAB SOALAN INI? / SOALAN SEBENAR · SAINS |
| 11–16 | Still held; a 5-second countdown | ANDA ADA 5 SAAT! |
| 16–22 | B is marked right, "Betul!" and the explanation | ADAKAH ANDA BETUL? / JAWAPAN: B · KERTAS TERBAKAR |
| 22–26.3 | Sofea in a battle, a victory | BAYANGKAN BELAJAR DALAM SEBUAH MMORPG. |
| 26.3–30 | End card | KOMEN MARKAH ANDA! |

**24 Sehari dalam EDUVENTURE** (39 s, Town Theme)
| Time | Picture | On screen |
|---|---|---|
| 0–5 | A screen zooms in: the loading screen, "Ketik untuk mula", Home | POV: ANDA BARU MASUK KE EDUVENTURE. |
| 5–11 | Greenhaven's name card; Sofea walks | PERTAMA, JOM TEROKA. |
| 11–18 | A battle: question, right answer, victory | MASA UNTUK SATU CABARAN. |
| 18–25 | The boat, her island, the lumber camp's wood collected | JOM TENGOK PULAU SAYA. / KEM BALAK · KUTIP KAYU |
| 25–32 | Danial arrives; they wave | KAWAN DATANG MENYAPA / TAK PERNAH BOSAN. |
| 32–35 | The camera pulls away | |
| 35–39 | End card | BAGAIMANA RUPA HARI ANDA? |

**25 Lebih daripada sekadar permainan** (38 s, Apple Cider)
| Time | Picture | On screen |
|---|---|---|
| 0–6 | A drawn study desk, pushing in | BAGAIMANA JIKA BELAJAR TERASA BERBEZA? |
| 6–12 | A notebook page turns away into the game; Sofea walks | BAGAIMANA JIKA ILMU MEMBUKA DUNIA BAHARU? |
| 12–20 | A wrong answer and its explanation; the next one right | SALAH? IA TERANGKAN SEBABNYA / SETIAP SOALAN, PELUANG UNTUK BELAJAR. |
| 20–29 | Quest complete, level up, her island | SETIAP CABARAN MEMBANTU ANDA BERKEMBANG. |
| 29–34 | Her friend; the camera pulls away; fade to black | BELAJAR. TEROKA. BERHUBUNG. |
| 34–38 | End card | PENGEMBARAAN MELANGKAUI BILIK DARJAH |

**26 Dari idea ke MMORPG** (38 s, Town Theme)
| Time | Picture | On screen |
|---|---|---|
| 0–6 | `docs/ROADMAP.md`, phases 0–4 as written | SETIAP IDEA BESAR BERMULA KECIL. / PELAN ASAL · 16 NOV 2026 |
| 6–13 | `src/game/levels.ts` as written; the test run | DIREKA. DIBANGUNKAN. DIPERBAIKI. / KOD SEBENAR · 469 KOMIT / 898 UJIAN AUTOMATIK LULUS |
| 13–21 | Before/after wipes: a battle, then the village | SATU PENAMBAHBAIKAN PADA SATU MASA. / SEBELUM · 21 NOV 2026 / KINI · 13 DIS 2026 |
| 21–29 | Friends, her island, the website's APK download | MEMBINA SEBUAH MMORPG PENDIDIKAN. / WEB & ANDROID |
| 29–34 | The camera pulls away; the logo | INI BARU PERMULAAN. |
| 34–38 | End card | IKUTI PERJALANAN EDUVENTURE |

**27 Satu dunia, dua cara bermain** (33 s, Plains Stage)
| Time | Picture | On screen |
|---|---|---|
| 0–5 | A computer and a phone, both playing | SATU PENGEMBARAAN. |
| 5–13 | The computer: Sofea walks with the keyboard | TEROKA DI KOMPUTER. / PELAYAR WEB · PAPAN KEKUNCI |
| 13–21 | The phone held sideways: the touch joystick | MAIN DI TELEFON. / TELEFON · KAYU BEDIK SENTUH |
| 21–29 | Both again | PILIHAN ANDA. PENGEMBARAAN ANDA. |
| 29–33 | End card | TEROKAI EDUVENTURE |

**28 Mitos lawan realiti** (33 s, Fairy Adventure)
| Time | Picture | On screen |
|---|---|---|
| 0–6 | A dark card with a question mark; a red cross stamps over it | MITOS: PERMAINAN PENDIDIKAN MEMBOSANKAN. |
| 6–12 | Flash; the camera pulls away from Sofea over the village | REALITI: BELAJAR BOLEH JADI SATU PENGEMBARAAN. |
| 12–17 | Sofea walks | TEROKA DUNIA FANTASI. |
| 17–23 | A maths battle, a victory | BELAJAR MELALUI CABARAN INTERAKTIF. |
| 23–29.5 | Danial and Sofea wave | BELAJAR BERSAMA-SAMA. |
| 29.5–33 | End card | FIKIR SEMULA TENTANG BELAJAR |

**29 5 minit pertama anda** (39 s, Apple Cider)
| Time | Picture | On screen |
|---|---|---|
| 0–5 | The live website; "Main percuma" | BARU DENGAN EDUVENTURE? JOM MULA. / SYEDFARIS04.GITHUB.IO/EDUVENTURE |
| 5–11 | Loading, "Ketik untuk mula", welcome, "Mulakan Pengembaraan", sign-up steps | LANGKAH 1 — MASUK KE DUNIA. |
| 11–17 | The creator: random looks, her name, Home | LANGKAH 2 — KENALI WATAK ANDA. / SEMUA PILIHAN PERCUMA |
| 17–23 | Into the world, the first tip, a walk | LANGKAH 3 — MULA MENEROKA. / W A S D ATAU KEKUNCI ANAK PANAH |
| 23–30 | Tok Rowan's quest; the battle | LANGKAH 4 — SAHUT CABARAN. / MISI PERTAMA · TOK ROWAN |
| 30–36 | Victory, quest complete, the first achievement | PENGEMBARAAN ANDA BERMULA DI SINI. |
| 36–39 | End card | CUBA EDUVENTURE HARI INI |

**30 Video rasmi** (40 s, Fairy Adventure)
| Time | Picture | On screen |
|---|---|---|
| 0–5 | Her island from above; a light opens | DUNIA PEMBELAJARAN SEDANG BERUBAH. |
| 5–11 | Sofea close; the boat; a walk | TEROKA DUNIA BAHARU. |
| 11–17 | Three battles (science, maths) | TEMUI ILMU BAHARU. |
| 17–23 | Quest complete, her island, wood collected | BINA PENGEMBARAAN ANDA SENDIRI. |
| 23–28 | Danial and Sofea | BERHUBUNG DENGAN PENGEMBARA LAIN. |
| 28–32 | Computer, then phone | MAIN CARA ANDA. / KOMPUTER / TELEFON |
| 32–37 | The camera pulls away; the logo and the tagline | PENGEMBARAAN MELANGKAUI BILIK DARJAH |
| 37–40 | End card | TEROKA. BELAJAR. MAIN. |
