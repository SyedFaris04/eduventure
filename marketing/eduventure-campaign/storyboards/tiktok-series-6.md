# TikTok series 6: videos 41–50 (December 2026)

The owner's sixth brief (13 Dec 2026), "EDUVENTURE AI Video Prompts 41–50": ten 9:16 videos (1080 × 1920, 30 fps,
30–60 s) on cinematic storytelling, gameplay, engagement, learning and the brand. The brief is in English; the owner
asked for Malay with a voice-over ("make sure to make it in malay language and make sure to have voiceover too"), so
every word on screen and the voice (Edge TTS, `ms-MY-OsmanNeural`) are Malaysian Malay.

**How the series follows the brief and the project's rules**
- "Use authentic EDUVENTURE assets and footage" / "record real browser and game footage": every gameplay shot is the
  real game in its Malay interface, recorded from a local dev server connected to the live Supabase project; the
  website shot is the live site. No AI-generated picture or video is used, although the brief is titled "AI Video
  Prompts": the scenes it describes as "cinematic 3D" are the game's own 3D world filmed with slow camera moves.
  Source: `source/recording/tt-v41-aisyah.capture.ts` (13 Dec 2026). The first run's Guardian fight stalled the
  encoder part-way (only its first 32 s are usable: video 49's question comes from there, `tt-v49-quiz`), and its
  creator shot lost the preview off-screen, so both were filmed again in a second run (`TT_ONLY=…`) with a second,
  identical "Aisyah" account and the creator page zoomed out to 70% so the preview and the options fit one screen.
  Every question on screen is listed with its shot and time in `assets/recordings/tt-v41-questions.json`.
- One new hero, **Aisyah** (15, lower secondary; blue tudung, explorer vest, a quill and a book bag), in every new
  gameplay shot. Her look is chosen on camera in the creator (video 46) and never changes. Exception: video 48's
  "playing together" scenes are series 5's real recordings of Hana and Ravi (two test accounts), as Aisyah has no
  friend in this run.
- **People studying (videos 42, 45, 50):** there is no live-action footage and no AI people. The "student at a desk"
  scenes are the drawn study desk from video 17 (books, an exercise book, a lamp), whose page opens into the game.
  No person is shown.
- **Subjects (videos 42, 50):** the subjects shown are what the game really asks. The Greenhaven Guardian fight has
  four rounds the game names itself: Matematik, Sains, Hikmah ("kata-kata dan hikmah": English, Malay, literature,
  general knowledge…) and Akhir (anything). Video 42 follows one real fight round by round. Each subject island's
  monsters ask that island's subjects (Pergunungan Matematik: maths; Pulau Sains: science; Kerajaan Bahasa: English
  and Malay; Bandar Teknologi: programming). The floating symbols are drawn decoration over the island shots; the fight itself is left clear, and the game's
  own card names the Guardian and each round, so no label is added over it.
- **Video 43, "do not generate fake buttons, menus, loading screens":** the live website, its real "Main percuma"
  button, the live game's loading screen and welcome page; then (local build, same code) sign-up, the creator and
  the first steps in the world. The pointer is drawn into the page by the recording (headless browsers show none).
- **Video 44, rewards "only if supported":** XP and gold come from the server after a win; the level-up is the
  game's own "Naik tahap!" from her first battles.
- **Video 46, customization "only if implemented":** the creator's real tabs (Badan, Rambut, Wajah, Pakaian,
  Kelengkapan, Nama), all free; "Pusing" turns the preview. Islands are playable, so her island is shown.
- **Video 48, "clearly distinguish proposed features":** every scene carries a tag. "✓ ADA DALAM PERMAINAN
  SEKARANG" (in the game now): playing with friends, the co-op Guardian, friend duels, the five open regions. These
  are implemented, so they are shown as real, not as concepts. Planned (not in the game): the game's own "Teroka
  Dunia" page, which lists seven regions as "Dibuka dalam Fasa N" (Hutan Ilmu, Runtuhan Sejarah, Daerah Universiti,
  Belantara Raksasa, Wilayah Klan, Kubu Bawah Tanah Purba, Arena Bos Dunia) between the five open ones ("Dibuka
  sekarang"). As the page mixes both, that stretch is tagged 'DIRANCANG = "DIBUKA DALAM FASA …"' (planned = the
  cards marked "opens in phase…"), labelled "7 WILAYAH LAGI DIRANCANG", and starts late in the scroll where most
  cards are planned. No concept art is made for them.
- **Video 49, a verified question:** `lsec-sci-015` (lower secondary science, from `content/questions`), exactly
  as the game asked it in the Guardian's science round: "Which of these is a chemical change?" (Ice melting / Paper
  burning / Sugar dissolving in water / Cutting paper; answer: paper burning). The card is a Malay translation and
  is labelled "SOALAN SEBENAR DARI PERMAINAN · DITERJEMAH"; options keep the game's order. The answer and the
  reason ("burning makes new substances… cannot easily be reversed") come from the game's own explanation, shown
  in the footage. Caveat: like every question in the bank, it is still "in review" (served because draft questions
  are switched on); a person should approve it in `/admin` before this video is posted.
- Not shown or claimed: player counts, testimonials, ratings, statistics, prizes, clans, trading, tournaments.

## Video by video

| Video | Length | Music | What it shows |
|---|---|---|---|
| 41 Dunia sedang menanti anda | 45 s | Fairy Adventure 0:00 | Light opening onto Greenhaven from the air; Aisyah in the village, Tok Rowan, a battle; sailing and the four subject islands; pull-away, logo, "Belajar tanpa sempadan" |
| 42 Satu permainan, pelbagai subjek | 40 s | Plains Stage 0:00 | The drawn desk opens into the Guardian fight: Matematik, Sains, Hikmah, then the final round and "Penjaga tunduk!"; each subject's island in between |
| 43 Apa berlaku bila anda masuk EDUVENTURE? | 50 s | Town Theme 0:00 | Website → "Main percuma" → loading → welcome; sign-up and creator in brief; first look at the world; walking; Tok Rowan; a battle; sailing |
| 44 Tingkatkan ilmu anda | 35 s | Plains Stage 0:15 | One battle: the question held with a countdown, her right answer, XP and gold, "Naik tahap!" |
| 45 Belajar sambil bermain | 40 s | Apple Cider 0:00 | The dimmed desk; the page opens into the world; exploring, a battle, Tok Rowan; the Guardian, an island, a level-up |
| 46 Bina pengembaraan anda sendiri | 40 s | Fairy Adventure 1:00 | A close orbit of Aisyah; the creator tab by tab; walking, sailing; building a pondok and path on her island; logo |
| 47 3 sebab untuk mencuba EDUVENTURE | 35 s | Plains Stage 0:08 | 01 explore (walking, aerial), 02 challenges (a battle), 03 progress (level-up, the Guardian beaten) |
| 48 Sekilas masa depan EDUVENTURE | 50 s | Town Theme 0:40 | Tagged "in the game now": the world, playing together, the co-op boss and a duel, the four subject islands; tagged "planned": the seven regions on the "Teroka Dunia" page |
| 49 Boleh anda jawab soalan ini? | 30 s | Plains Stage 0:25 | One real question, held, with a 5-second countdown; the answer and why; "komen di bawah" |
| 50 Filem rasmi jenama | 60 s | Fairy Adventure 1:10 | Light opening; the drawn desk; exploring and learning; a battle on each subject island; the horizon; logo and tagline |

Every video ends with the standard end card (logo, the real website and its QR code, the AI-voice label).

## Timings
Voice lines and their frames: `source/voiceover/tt6.json`. Cuts, labels and sound effects: `source/compositions/TikTokSeries6.tsx`.
