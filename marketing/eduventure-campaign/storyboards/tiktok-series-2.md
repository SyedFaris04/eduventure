# TikTok series 2: videos 5–10 (December 2026)

The owner's second brief (12 Dec 2026): six more 9:16 videos (1080 × 1920) in a fantasy-RPG promo style, with
upbeat music and short captions, all in Malaysian Malay because the audience is Malaysian. "Use supplied real gameplay
footage as the primary source. Do not fabricate gameplay mechanics, UI, maps or features."

**How the series follows the brief and the project's rules**
- Every gameplay shot is the real game in its Malay interface, recorded by `source/recording/tt-v5…tt-v10-*.capture.ts`
  (plus clips from the first series, `tt-*`, and the first campaign's 21 Nov 2026 clips, `game-*` and `lab-*`, used
  only as the "before" in video 10).
- No voice-over: the brief asks for music and short captions. (A Malay voice-over can be added later, as in videos
  1–4.) The end card therefore has no "AI voice" note. There is no AI-generated picture or video in these videos.
- The only drawn-in elements are the logo, labels, sparkles, a computer-monitor and phone body around footage, and
  video 8's floating books and subject symbols, which are a motion graphic over the real Academic Library.
- Numbers are the live game's: 630 published questions in 25 subjects; 65 My island items
  (`content/island-items.json`); development started 16 Nov 2026 (the repository's first commit).
- Off-camera help, said plainly: in video 6, before filming, the new player opened the 15 treasure chests (300 gold),
  gathered materials from real Greenhaven nodes through the game's own harvest call and won three battles, so the
  build could be filmed in one sitting. Everything on camera is the game doing its normal thing.

## What each claim rests on

| On screen | The real feature | Footage |
|---|---|---|
| Weather changes (sun to rain) | Each island's weather follows a shared clock and changes spell every 6 minutes, with a 3 s fade (`src/world3d/weather.ts`, decision #73). The recording moves the page's clock to just before a real change, so the game's own fade plays on camera (`tt-v5-sun`, rain to sun, was recorded too but isn't used) | `tt-v5-rain` |
| Mist, snow, sparks, petals | Science Island, Mathematics Mountains, Technology City and Language Kingdom weathers, picked with `?weather=` | `tt-v5-mist`, `-snow`, `-sparks`, `-petals` |
| Festival decorations | The Kampung's decorations for Chinese New Year, Hari Raya, Deepavali and Merdeka (`festivals` table; previewed with `?festival=`) | `tt-v5-cny`, `-raya`, `-deepavali`, `-merdeka` |
| Players exploring together | The live room server, two players on two devices | `tt-meet` |
| Gather, craft a tool | Three slashes harvest a node; the camp workbench makes a stone axe from wood and stone | `tt-v6-harvest`, `tt-v6-craft` |
| My island, build, decorate | The build panel places a Pondok and garden items on the player's own island | `tt-v6-sail`, `tt-v6-house`, `tt-v6-garden` |
| Production building, upgrade | The lumber camp's plot: build with gold, then "Naik taraf" to level 2 (decision #76) | `tt-v6-lumber` |
| 65 items to build | Every My island item, laid out by the world lab's showcase | `tt-lab-showcase` |
| Computer: keyboard | The same game in a 1280 × 720 browser window | `tt-v7-desktop-walk`, `tt-v7-desktop-battle` |
| Phone: joystick, tap to move | A phone held sideways (decision #46): the floating joystick, then the Settings choice "Ketik untuk bergerak". A soft circle shows the finger, like a phone's "show taps" option | `tt-v7-joystick`, `tt-v7-tap`, `tt-phone-battle` |
| (not claimed) | Each device plays as its own guest; the video never says progress moves between devices | |
| Pick your subjects | Sign-up's subject step (a lifelong learner picks Bahasa Melayu and General Knowledge) | `tt-v8-pick` |
| Many subjects | Greenhaven's monsters ask the player's own subjects; Science, Mathematics and English from the first series (subjects logged in `tt-subjects.json`) | `tt-v8-battle-1`, `tt-battle-*` |
| Japanese, Mandarin, Arabic, Python | Language Hall and Code Academy lessons; Python runs for real in the browser | `tt-v8-japanese`, `-mandarin`, `-arabic`, `-python` |
| First quest, reward, level up | Tok Rowan's first quest (talk, calm a monster, report back) pays 30 XP, 20 gold and the Leaf Crown (`story_quests` 'gh_arrival'); those 30 XP bring the first level-up, shown in the same window ("Naik tahap!") | `tt-v9-quest`, `tt-v9-battle-1`, `tt-v9-report`, `tt-v9-reward` |
| Wear the reward, achievements | The shop's Wear button for owned items; the Adventure Journal's achievements | `tt-v9-wear`, `tt-v9-journal`, `tt-v9-hero` |
| Before and after | The same battle and the same Kampung recorded on 21 Nov 2026 and on 12 Dec 2026: since then the game gained its new brand, weather, the defeat cutscene, the story, achievements, production buildings and more (`git log`) | `game-battle-1` / `tt-battle-1`, `lab-kampung` / `tt-v5-rain` |
| Share your feedback | Home → Hantar maklum balas (a phone held sideways: Home → Lagi → Hantar maklum balas; also in the world's Settings), the game's own form (filled in on camera, never sent) | `tt-v10-feedback` |

Not shown, because they aren't true or aren't built: progress syncing between devices as a feature, player counts,
awards, milestones, clans, trading.

## The six videos

Compositions: `source/compositions/TikTokSeries2.tsx` (`T5-World` … `T10-Behind`); every word is in
`source/tiktok/copy.ts` (`TT2`). 30 fps; each ends on the end card (logo, badge, two lines, QR code, website).

### Video 5: Dunia yang hidup (29 s, Fairy Adventure from 0:40)
| Time | Footage | On screen |
|---|---|---|
| 0–4 s | `tt-v5-aerial`: the Kampung from the air, drifting toward the hero | DUNIA YANG PENUH *KEMUNGKINAN.* |
| 4–10 s | `tt-v5-rain`: sunshine, then the real weather change to rain | SETIAP SUDUT ADA SESUATU *UNTUK DITEMUI.* · tag CUACA SEBENAR DALAM PERMAINAN · CERAH → HUJAN |
| 10–16 s | `tt-v5-mist`, `-snow`, `-sparks`, `-petals`, 1.5 s each | KABUS · SALJI · PERCIKAN CAHAYA · KELOPAK BUNGA |
| 16–20.8 s | `tt-v5-cny`, `-raya`, `-deepavali`, `-merdeka`, 1.2 s each | tag HIASAN PERAYAAN DALAM PERMAINAN · festival names |
| 20.8–22.4 s | `tt-meet`: two players wave | tag PERMAINAN SEBENAR · 2 PERANTI |
| 22.4–25 s | logo reveal | SELAMAT DATANG KE *EDUVENTURE.* |
| 25–29 s | end card | DUNIA YANG HIDUP MENANTI ANDA / MAIN PERCUMA DI WEB & ANDROID |

### Video 6: Bina dunia kecil anda (32 s, Apple Cider from 0:20)
| Time | Footage | On screen |
|---|---|---|
| 0–3 s | `tt-v6-tour`: the finished island | PULAU ANDA. *PENGEMBARAAN ANDA.* |
| 3–17 s | `tt-v6-harvest`, `-craft`, `-sail`, `-house`, `-garden` (sped up) | step labels: KUMPUL BAHAN · BUAT ALATAN · BELAYAR KE PULAU ANDA · BINA RUMAH · HIAS TAMAN |
| 17–21.5 s | `tt-v6-lumber`: build the lumber camp, then upgrade it | BINA. NAIK TARAF. *BERKEMBANG.* · BINA KEM BALAK → NAIK TARAF |
| 21.5–24.5 s | `tt-lab-showcase`: every My island item | 65 BARANG UNTUK DIBINA · tag DUNIA PERMAINAN SEBENAR |
| 24.5–28 s | `tt-v6-tour` | CIPTA SESUATU *MILIK ANDA SENDIRI.* |
| 28–32 s | end card | BINA PULAU IMPIAN ANDA / MAIN PERCUMA DI WEB & ANDROID |

### Video 7: Pengembaraan anda, di mana-mana (26 s, Plains Stage from 0:30)
| Time | Footage | On screen |
|---|---|---|
| 0–3 s | `tt-lab-dropin` | SATU *PENGEMBARAAN.* |
| 3–9 s | `tt-v7-desktop-walk`, `-desktop-battle` inside a computer monitor | PELBAGAI CARA *UNTUK BERMAIN.* · KOMPUTER · PAPAN KEKUNCI |
| 9–14.5 s | `tt-v7-joystick` inside a phone held sideways (finger circle shown) | tag PERMAINAN SEBENAR · TELEFON · TELEFON · KAYU BEDIK |
| 14.5–20 s | `tt-v7-tap` | TELEFON · KETIK UNTUK BERGERAK |
| 20–22 s | `tt-phone-battle` | PENGEMBARAAN ANDA, KE MANA SAHAJA *ANDA PERGI.* |
| 22–26 s | end card | MAIN DI WEB ATAU ANDROID / PERCUMA · TIADA IKLAN |

### Video 8: Setiap subjek satu pengembaraan (31 s, Fairy Adventure from 1:20)
| Time | Footage | On screen |
|---|---|---|
| 0–4 s | `tt-library` (blurred) with floating books and symbols | BELAJAR TAK SEMESTINYA *MEMBOSANKAN.* |
| 4–6.5 s | `tt-v8-pick`: Bahasa Melayu and General Knowledge picked | PILIH SUBJEK ANDA |
| 6.5–17 s | `tt-v8-battle-2` (BM, then GK), `tt-battle-maths`, `-science`, `-language` | TEROKA *PELBAGAI SUBJEK.* · tags BAHASA MELAYU · PENGETAHUAN AM · MATEMATIK · SAINS · BAHASA INGGERIS |
| 17–25 s | `tt-v8-japanese`, `-mandarin`, `-arabic`, `-python`, 2 s each | JADIKAN ILMU SATU *PENGEMBARAAN.* · tags BAHASA JEPUN · BAHASA MANDARIN · BAHASA ARAB · PYTHON · KOD SEBENAR |
| 25–27 s | logo reveal | |
| 27–31 s | end card | 630 SOALAN · 25 SUBJEK / MAIN PERCUMA DI WEB & ANDROID |

### Video 9: Dari pemula ke legenda (29 s, Town Theme from 0:15)
All nine V9 clips come from one recording run, so it is the same player throughout.

| Time | Footage | On screen |
|---|---|---|
| 0–3 s | `tt-creator` | SETIAP PERJALANAN *BERMULA DI SUATU TEMPAT.* |
| 3–6 s | `tt-v9-quest`: Tok Rowan gives the first quest | MISI PERTAMA |
| 6–9.5 s | `tt-v9-battle-1`: a right answer, then the win cutscene | SETIAP CABARAN MENJADIKAN ANDA *LEBIH KUAT.* · tag PERMAINAN SEBENAR · MENANG |
| 9.5–14.5 s | `tt-v9-report`, `tt-v9-reward`: "Misi selesai!" +30 XP, +20 emas, Mahkota Daun, "Naik tahap!" | GANJARAN: MAHKOTA DAUN (coins), then NAIK TAHAP (sparkles) |
| 14.5–17.5 s | `tt-v9-wear`: the crown "Sedang dipakai" in the shop | |
| 17.5–20.5 s | `tt-v9-journal`: "Pengembaraan Pertama" earned, the achievements list | PENCAPAIAN |
| 20.5–25 s | `tt-v9-hero`: the hero, facing the camera, wearing the crown | KISAH ANDA. KEMAJUAN ANDA. *PENGEMBARAAN ANDA.* |
| 25–29 s | end card | MULAKAN KISAH ANDA HARI INI / MAIN PERCUMA DI WEB & ANDROID |

### Video 10: Di sebalik dunia EDUVENTURE (34 s, Town Theme from 1:00)
| Time | Footage | On screen |
|---|---|---|
| 0–4 s | `lab-kampung` (21 Nov) | SETIAP DUNIA HEBAT BERMULA *DENGAN SATU IDEA.* · BERMULA 16 NOV 2026 |
| 4–9 s | `game-walk`, `game-battle-1`, `lab-science` (21 Nov) | DIBINA *DENGAN VISI.* · SEBELUM · 21 NOV 2026 |
| 9–19 s | before / after wipes: `game-battle-1` → `tt-battle-1`, `lab-kampung` → `tt-v5-rain` | DIPERBAIKI DALAM SETIAP *KEMAS KINI.* · SEBELUM · 21 NOV 2026 / KINI · 12 DIS 2026 |
| 19–24.3 s | `tt-v6-lumber`, `tt-v5-raya`, `tt-v9-journal`, `tt-meet` | JADILAH SEBAHAGIAN DARIPADA *PERJALANAN INI.* · KINI · 12 DIS 2026 |
| 24.3–30 s | `tt-v10-feedback`: the feedback form filled in (never sent) | CUBA EDUVENTURE DAN *KONGSI MAKLUM BALAS ANDA.* |
| 30–34 s | end card | CUBA & KONGSI MAKLUM BALAS ANDA / LAMAN UTAMA → HANTAR MAKLUM BALAS |
