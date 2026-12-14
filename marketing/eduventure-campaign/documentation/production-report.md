# EDUVENTURE promotional campaign: production report

Produced 2026-11-21 on the owner's laptop, with free tools only. No paid assets, no AI-generated images or video, no
stock footage.

## 1. Environment and capabilities
| Item | Found |
|---|---|
| OS | Windows 11 Home Single Language (10.0.26300) |
| CPU | Intel Core i5-12450H, 8 cores / 12 threads |
| RAM | 15.7 GB (about 3 GB free while working, so renders run 3 frames at a time) |
| GPU | NVIDIA GeForce RTX 4050 Laptop + Intel UHD; Chrome renders WebGL on the GPU through ANGLE D3D11 |
| Disk | About 54 GB free on C: |
| Screen | 1920 × 1080 |
| Node.js / npm | 22.15.1 |
| Python | 3.12.9 (with Pillow) |
| Git | 2.52.0 |
| FFmpeg / FFprobe | Not on PATH; used the copies bundled with Remotion |
| Chrome / Edge | Installed |
| Playwright | Installed in the project (@playwright/test) |
| Remotion | Not installed before; added locally to this folder only (4.0.545) |
| Video apps | OBS Studio, Blender, Adobe Acrobat. No After Effects, Premiere, DaVinci Resolve or CapCut |
| Text-to-speech | Windows SAPI voices (David, Zira, Huihui): robotic, so not used for narration |

**Workflow chosen:**
- **Playwright** drives the real game and records it. The page is streamed from Chrome's screencast into FFmpeg.
  Chrome runs off-screen on the GPU at a forced 2× pixel ratio, so frames come out a true 1080 × 1920.
- **Remotion** (React, the same stack as the game) composes the videos: real footage, motion graphics drawn in code,
  CC0 music and sound effects.
- **FFmpeg and FFprobe** encode the videos and check them.

OBS could record the screen too, but it can't be scripted to replay the same game session exactly. Remotion keeps
every video editable and re-renderable.

Nothing was installed globally and no system settings were changed. Remotion lives in this folder's own
`node_modules`, and it downloads its headless Chrome into that folder.

## 2. The game as it is today (what the videos may show)
| Feature | Status | How it appears |
|---|---|---|
| 3D world: Greenhaven Kampung + Science Island, Mathematics Mountains, Technology City, Language Kingdom | ✅ Working | Real footage |
| Battles answered with real questions (630 questions, 25 subjects, 8 question types) | ✅ Working | Real footage, tagged REAL GAMEPLAY |
| XP, gold, levels, unlocks, combos, missions | ✅ Working | Real footage (the real "Level up! You are now level 2" screen) |
| "Why not?" explanation after a wrong answer | ✅ Working | Real footage |
| Character creator ("Surprise me") | ✅ Working | Real footage |
| Knowledge pet (hatch at level 2, grows by learning) | ✅ Working | Real footage |
| Shop and equipment | ✅ Working | Real footage |
| Harvesting (slash trees, rocks, herbs, crystals) | ✅ Working | Real footage |
| My island: build and decorate, 50 items | ✅ Working | The game's real models, laid out in the dev world lab; tagged "50 THINGS TO BUILD" |
| Camp builds and whiteboard (built together by an island's players) | ✅ Working | Real game world (dev lab, camp finished) |
| Festivals (Hari Raya, Chinese New Year, Deepavali decorations) | ✅ Working (dates in the database) | Real game world (dev lab festival preview) |
| Code Academy (Python, JavaScript), Language Hall (English, Bahasa Melayu) | ✅ Working | Real footage |
| Web and Android (APK) | ✅ Live | The end card: EARLY ACCESS · FREE · WEB & ANDROID |
| Multiplayer: see other players, emotes | 🟡 Built, not online (room server not deployed) | Recorded against a local room server; tagged **MULTIPLAYER · COMING SOON**; captions say "play with friends", the narration says "soon" |
| Friends lists, chat, clans, leaderboards, tournaments | ⬜ Planned (Phase 5/6) | Not shown as working; one tag: **CLANS & LEADERBOARDS · PLANNED** |
| Clan headquarters, world boss, PvP | ⬜ Planned | Not shown |

**Wording rules used:**
- Every gameplay claim matches the table above. No player counts, ratings or testimonials.
- "Early access" and "free" are accurate: there are no purchases.
- The key art is used for the hook and the logo, never presented as gameplay.
- The key art's painted "Tip: Join a clan…" line is kept out of frame (clans aren't built).

## 3. Deliverables
See section 5 for the exact export paths and the check results.

| # | Deliverable | Where |
|---|---|---|
| 1 | Main 43 s trailer | `exports/*/eduventure-A-main-trailer.mp4` |
| 2 | Three short videos (B learning, C RPG, D community) | `exports/*/eduventure-B-learning.mp4`, `-C-rpg.mp4`, `-D-community.mp4` |
| 3 | Vertical exports per platform | `exports/tiktok`, `instagram`, `youtube-shorts`, `threads` (1080 × 1920 H.264/AAC MP4) |
| 4 | Editable source project | `source/` (Remotion), `source/recording/` (capture scripts), `assets/` |
| 5 | Voice-over scripts | `scripts/*.md` |
| 6 | Storyboards | `storyboards/main-trailer.md` (all four videos) |
| 7 | Instagram captions | `captions/instagram.md` |
| 8 | TikTok captions | `captions/tiktok.md` |
| 9 | Threads posts | `captions/threads.md` |
| 10 | Feedback campaign copy and form | `captions/feedback-campaign.md` |
| 11 | Asset credits | `documentation/asset-credits.md` |
| 12 | This report | `documentation/production-report.md` |
| 13 | How to edit and re-export | `documentation/editing-guide.md` |

## 4. Quality control (all passed, 2026-11-21)
`node source/render-all.mjs --check` runs these checks with FFprobe and FFmpeg. The full results are in
`exports/check-report.json`.

| Video | Duration | Size | Video | Audio | Loudness | True peak | Black frames |
|---|---|---|---|---|---|---|---|
| A, main trailer | 43.01 s | 26.9 MB | 1080 × 1920, 30 fps, H.264, yuv420p (bt709) | AAC 192 kb/s, 48 kHz | −17.8 LUFS | −1.8 dBTP | none |
| B, learning | 25.00 s | 9.2 MB | same | same | −17.5 LUFS | −1.5 dBTP | none |
| C, RPG | 25.00 s | 13.5 MB | same | same | −18.7 LUFS | −1.8 dBTP | none |
| D, community | 20.01 s | 11.1 MB | same | same | −19.7 LUFS | −2.6 dBTP | none |

**Also checked by looking at frames sampled every 1–1.5 s from each finished video** (contact sheets):
- the captions are spelled right and read clearly at phone size, inside the safe zone;
- no caption covers the question being asked;
- the logo is clean (cut out from the key art, with no sky box);
- the key art's painted loading bar and its "Join a clan" tip are never in frame;
- every honesty label is in place: REAL GAMEPLAY, COMING SOON, PLANNED;
- the end card shows the real website and a QR code that opens it.

**Fixed during review:**
- the hook zoom was too soft;
- the painted interface showed in the logo shot;
- captions overlapped the battle interface (now a framed screen card);
- `*gold*` phrases of several words showed their asterisks;
- the island montage was blurred by the cut transition;
- the end-card lines overlapped;
- the true peak was −0.2 dBTP (a master gain brought it to −1.5 dBTP or lower);
- the colour range was full-range (yuvj420p), now standard yuv420p bt709.

**Not checked:**
- **How it sounds:** I can't listen. The levels were measured, not heard, so watch each video once with sound on.
- **Upload previews:** not checked on a real Instagram or TikTok upload.

## 5. Exports (rendered and checked)
All four platforms take the same file: 1080 × 1920 H.264/AAC MP4.
```
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-A-main-trailer.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-B-learning.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-C-rpg.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-D-community.mp4
```
The same four files are in `exports\instagram\`, `exports\youtube-shorts\` and `exports\threads\`.

The exports and recordings are not in git (they are large). Back up `exports/` and `assets/recordings/` yourself, for
example to Google Drive.

## 6. Notes and limits
- **No voice-over is rendered.**
  - Windows' built-in voices sound robotic and would cheapen the trailer.
  - The videos are captioned so they work muted, which is how most people scroll.
  - Scripts are in `scripts/`. Recording one and setting the `voiceover` field adds it; the music ducks automatically.
- **No social handles or feedback form exist yet, so none are shown.** Fill in the fields when they exist (see the editing guide). The website and QR code are real.
- **Footage limits:**
  - The gameplay was recorded in a portrait window; on phones the game plays sideways. Video D shows the real sideways phone layout in a phone frame.
  - The multiplayer shot was recorded against a local room server, because the online one isn't deployed. It is labelled COMING SOON.
  - The "Wave" emote didn't fire in that recording, so the shot shows the second player walking up, not waving.
  - The boat ride wasn't used: in portrait the boat sits at the edge of the frame.
- **Remotion licence:** free for individuals and companies of up to 3 people. A larger company needs a paid licence.
- **The 630 questions are still "in review":** they are served in the early-access game, but per the project's standing rules a person should approve them before a full launch.

## 7. Bahasa Melayu versions (added 2026-11-21)
The owner wants to reach Malaysian players first, so each video now has a Bahasa Melayu version: Malay on-screen
text (`source/copy.ts`, using the game's own Malay terms) and a male Malay voice-over (Microsoft's ms-MY-OsmanNeural
voice, generated through Edge's free read-aloud service because Azure wasn't available; see the licence caveat in
asset-credits.md), timed line by line to the cuts, with the music ducking under the voice. The English versions are
unchanged.

**Wording notes:**
- The game calls the Language Hall "Dewan Bahasa", which is close to the name of the government agency Dewan Bahasa dan Pustaka. The videos say "Pelajaran Bahasa" instead. The owner may want to rename it in the game too.
- The Malay captions and the voice script need a native speaker's read before posting (the project's standing rule for Malay text).

**Bahasa Melayu checks (2026-11-21, all passed):**

| Video | Duration | Size | Loudness | True peak | Black frames |
|---|---|---|---|---|---|
| A-BM | 43.01 s | 27.1 MB | -17.7 LUFS | -3 dBTP | none |
| B-BM | 25.00 s | 9.3 MB | -17.6 LUFS | -3 dBTP | none |
| C-BM | 25.00 s | 13.6 MB | -17.9 LUFS | -2.4 dBTP | none |
| D-BM | 20.01 s | 11.2 MB | -17.8 LUFS | -3.8 dBTP | none |

**The mix:**
- Each voice line is levelled to −16 LUFS.
- The music dips to 30% under the voice, and effects to 55%.
- The voice was measured, not heard, at about 9 dB above the music.

**The voice:**
- Lines start on their shots and can run up to 0.7 s past a cut. They never overlap, and each video's voice ends before its last 0.4 s.
- How it was generated, and the licence caveat for Edge's free read-aloud voice, are in asset-credits.md.

**Exports:**
```
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-A-main-trailer-BM.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-B-learning-BM.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-C-rpg-BM.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-D-community-BM.mp4
```
The same files are in `exports\instagram`, `youtube-shorts` and `threads`.

## 8. TikTok series (added 2026-12-12)
The owner's brief: four Malay videos of 25–30 s for TikTok (also Reels and Shorts), posted on days 1, 3, 5 and 7, built
only from real, working features. The plan, the shot lists and what each claim rests on are in
`storyboards/tiktok-series.md`; the captions, pinned comments and the pre-post checklist are in
`captions/tiktok-series.md`.

**How it was made:**
- **Footage:** all new, recorded on 12 Dec 2026 by `source/recording/tt-*.capture.ts` from the game's Malay interface
  (the recording browser's language is `ms-MY`), against the live Supabase project and the live room server.
  - Solo play, islands, battles, level-up, the pet, Code Academy and the Language Hall: `tt-solo`.
  - Two players on two devices (friend code, chat, party, waving, the Guardian fought together): `tt-friends`. Guests
    can't add friends, so its two accounts are teenagers approved by the owner's admin account as their parent (as in
    `tests/e2e/coop.spec.ts`), and are unlinked afterwards.
  - The live website (`Main percuma` → loading → `Mulakan Pengembaraan`, the APK button): `tt-site`.
  - A phone held sideways, using the game's "tap to walk" setting: `tt-phone`.
  - Cinematic island shots from the game's own world lab: `tt-lab`.
- **Voice and subtitles:** `source/voiceover/tt.json`, generated with `node source/voiceover/tts.mjs --edge
  --data=tt.json`. Each voice line is also the subtitle shown while it plays.
- **Compositions:** `source/compositions/TikTokSeries.tsx` (`T1-Reveal`, `T2-Learning`, `T3-Friends`, `T4-Start`). All
  on-screen words are in `source/tiktok/copy.ts`.
- **Rendering:** `node source/render-all.mjs T1 T2 T3 T4`.

**Checks (2026-12-12, all passed):**

| Video | Duration | Size | Loudness | True peak | Black frames |
|---|---|---|---|---|---|
| T1 Pengembaraan bermula | 27.01 s | 18.9 MB | -17.8 LUFS | -1.2 dBTP | none |
| T2 Belajar jadi pengembaraan | 28.50 s | 17.5 MB | -17.3 LUFS | -1.2 dBTP | none |
| T3 Main bersama kawan | 28.01 s | 17.9 MB | -18.1 LUFS | -2.7 dBTP | none |
| T4 Mulakan sekarang | 29.01 s | 17.8 MB | -18.4 LUFS | -1.3 dBTP | none |

All four are 1080 × 1920, 30 fps, H.264 (yuv420p) with AAC audio. Stills and contact sheets of every second were
checked for overlaps (headline, tag, subtitles, game panels).

**Exports:**
```
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-1-pengembaraan-bermula.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-2-belajar-jadi-pengembaraan.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-3-main-bersama-kawan.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-4-mulakan-sekarang.mp4
```
The same files are in `exports\instagram`, `youtube-shorts` and `threads`.

**Limits:**
- **Not listened to.** The mix was measured, not heard. Watch each video once with sound on before posting.
- **Malay review.** The Malay subtitles, headlines and captions need a native speaker's read before posting.
- **The voice's licence caveat** in asset-credits.md applies (Edge's read-aloud service). The end cards say the voice
  is AI-generated; turn on TikTok's AI-generated content label too.
- **English inside the game.** The questions and lessons shown are in English: the question bank and the Code
  Academy are written in English, and the Language Hall clip teaches English. The game's menus are in Malay.
- **Weather.** The meeting shot in video 3 is in the rain: the kampung's real weather at that moment (the friends
  recording didn't override it, as the solo one did).
- **The friends feature** needs an account: guests can't add friends, and under-18s need a parent's approval first.
  The day-5 pinned comment says so.
- **No AI-generated images or video were used.** The cinematic shots are the game's own 3D islands.


## 9. TikTok series 2: videos 5–10 (added 2026-12-12)
The owner's second brief: six more 9:16 videos in Malaysian Malay, fantasy-RPG promo style, upbeat music and short
captions, "real gameplay footage as the primary source", nothing invented. Posted on days 9, 11, 13, 15, 17 and 19.
The plan, what each claim rests on and the shot-by-shot timings are in `storyboards/tiktok-series-2.md`; captions,
pinned comments and hashtags are in `captions/tiktok-series-2.md`.

**How it was made:**
- **Footage:** recorded on 12 Dec 2026 from the game's Malay interface by `source/recording/tt-v5-world`,
  `tt-v6-island`, `tt-v7-devices`, `tt-v8-subjects`, `tt-v9-progress` and `tt-v10-dev` (`.capture.ts`), sharing
  helpers in `play.ts`. Clips from the first TikTok series (`tt-*`) are reused, and the first campaign's 21 Nov clips
  (`game-*`, `lab-*`) appear only as the "before" in video 10. `TT_ONLY=<shot>` re-takes single shots (the rest of the
  script still plays, unfilmed).
- **Off camera, said plainly:** video 6's new player opened the 15 treasure chests, gathered materials through the
  game's own harvest call and won three battles before filming, so the build fits one sitting. Video 5's weather
  change is real, but the recording moved the page's clock to just before a change. Video 7's white circle marks the
  finger, like a phone's "show taps" option.
- **Malay voice-over** (added at the owner's request after the first render): Microsoft's Malaysian neural voice
  Osman, as in videos 1–4, generated by `node source/voiceover/tts.mjs --edge --data=tt2.json` into
  `assets/audio/vo/tt2/`. The script is in `source/voiceover/tt2.json` and is burnt in as subtitles; the music dips
  under each line. The end cards say "Suara latar dijana AI". No AI-generated pictures or video.
- **Compositions:** `source/compositions/TikTokSeries2.tsx` (`T5-World` … `T10-Behind`), with the monitor frame,
  before/after wipe and magic-library intro in `source/components/TikTok2.tsx`. All words are in
  `source/tiktok/copy.ts` (`TT2`).
- **Rendering:** `node source/render-all.mjs T5 T6 T7 T8 T9 T10`.

**Checks (2026-12-12, all passed; re-rendered with the voice-over):**

| Video | Duration | Size | Loudness | True peak | Black frames |
|---|---|---|---|---|---|
| T5 Dunia yang hidup | 29.01 s | 27.6 MB | -17.4 LUFS | -2.2 dBTP | none |
| T6 Bina pulau anda | 32.00 s | 32.3 MB | -18.0 LUFS | -3.5 dBTP | none |
| T7 Main di mana-mana | 26.00 s | 14.9 MB | -17.4 LUFS | -2.0 dBTP | none |
| T8 Setiap subjek | 31.02 s | 14.3 MB | -17.0 LUFS | -4.2 dBTP | none |
| T9 Dari pemula ke legenda | 29.01 s | 21.1 MB | -17.9 LUFS | -1.5 dBTP | none |
| T10 Di sebalik EDUVENTURE | 34.01 s | 20.4 MB | -17.8 LUFS | -3.0 dBTP | none |

All six are 1080 × 1920, 30 fps, H.264 (yuv420p) with AAC audio, inside the brief's length for each video.
Quarter-size previews were checked second by second for overlaps (headlines, tags, labels, game windows). After the
voice-over, half-size previews were checked at the middle of every voice line: the subtitles cover no question,
dialog text or reward, and the labels sit above them. The voice is in the mix: in video 9, a stretch with a voice
line measures 1.9 dB louder than the gap after it, even though the music is dipped by about 10 dB under the voice.

**Exports:**
```
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-5-dunia-yang-hidup.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-6-bina-pulau-anda.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-7-main-di-mana-mana.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-8-setiap-subjek.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-9-pemula-ke-legenda.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-10-di-sebalik-eduventure.mp4
```
The same files are in `exports\instagram`, `youtube-shorts` and `threads`.

**Limits:**
- **Not listened to.** The mix was measured, not heard. Watch each video once with sound on before posting.
- **Malay review.** The voice-over, headlines, labels and captions need a native speaker's check before posting.
- **English inside the game.** Most questions and the lessons' explanations are in English (the question bank is
  written in English); the game's menus are in Malay. Video 8's Bahasa Melayu questions test Malay words, with English instructions.
- **Two game bugs show on screen, small:** the battle card's subject chip shows the raw id `malay_language` for
  Bahasa Melayu (only four subjects have a name in the locales), and the generic window's close button is labelled
  "Close" in every language (screen readers only; not visible).
- **Video 9's level-up** comes from the quest reward ("Naik tahap!" in the "Misi selesai!" window): in this run the
  quest's 30 XP crossed level 2.
- **AI voice, so label it:** turn on each platform's AI label when posting (TikTok "AI-generated content",
  Instagram "AI info", YouTube "Altered or synthetic content"). There are no AI-generated images or video.
- **Edge read-aloud service:** the voice comes from Microsoft Edge's free read-aloud service (`--edge`), as for
  videos 1–4, because there is no Azure key. Its terms don't clearly cover adverts; with an Azure Speech key in
  `.env.local`, `node source/voiceover/tts.mjs --data=tt2.json` regenerates the same voice through the paid service.

## 10. TikTok series 3: videos 11–20 (added 2026-12-12)
The owner's third brief: ten more 9:16 videos "like a professional gaming advertisement", 25–40 s each, real
gameplay for every mechanic, nothing invented, with a Malay voice-over ("make sure to also use malay and also add the
malay voiceover"). Posted on days 21–39. The plan, what each claim rests on and the shot-by-shot timings are in
`storyboards/tiktok-series-3.md`; captions, pinned comments and hashtags are in `captions/tiktok-series-3.md`.

**How it was made:**
- **Footage:** recorded on 12 Dec 2026 from the game's Malay interface by `source/recording/tt-v11-together.capture.ts`:
  four test players (Aina, Hafiz, Mei Ling, Arjun; 15-year-old accounts approved by the owner's admin account as their
  parent, the link removed after, the accounts left marked as test accounts) on four devices, a friend duel, the
  Arena page, the character creator, the four meeting in Greenhaven, a player card's hide and report options (nothing
  sent) and today's missions. Clips from the earlier TikTok series (`tt-*`) are reused. Three runs: the first duel
  answered the wrong question (prompts repeat in the bank, so answers are now matched on the options on screen too);
  the second froze with four 3D windows filming at once (the last two players now join after the duel, in small
  windows). Recordings are git-ignored, as before.
- **No AI pictures or video.** The "cinematic" moments are edits over real recordings (a light opening the dark, a
  warm morning tint, push-ins) and one drawn study desk in video 17 (`source/components/TikTok3.tsx`).
- **Malay voice-over:** Microsoft's Malaysian neural voice Osman, generated by
  `node source/voiceover/tts.mjs --edge --data=tt3.json` into `assets/audio/vo/tt3/`; burnt in as subtitles, with the
  music dipped under each line. End cards say "Suara latar dijana AI".
- **Compositions:** `source/compositions/TikTokSeries3.tsx` (`T11-Quest` … `T20-Flagship`), reusing series 2's
  frame, cuts, headlines and labels. All words are in `source/tiktok/copy.ts` (`TT3`).
- **Rendering:** `node source/render-all.mjs T11 T12 T13 T14 T15 T16 T17 T18 T19 T20`.

**Not in the videos, because the game doesn't have them:** clans (video 19 shows parties and the team boss), a
sunrise or day–night cycle (videos 11 and 18 use an editing tint and the real weather change), and an Elo number on a
leaderboard (the Arena shows rank titles from the rating; its weekly leaderboard was empty that week and says so).

**Checks (all passed, 2026-12-13):**

| Video | Length | Size | Loudness | True peak | Black frames |
|---|---|---|---|---|---|
| T11 Pengembaraan bermula | 32.00 s | 26.7 MB | -18.3 LUFS | -2.6 dBTP | none |
| T12 Lebih kuat bersama | 33.00 s | 18.4 MB | -17.6 LUFS | -3.5 dBTP | none |
| T13 Uji ilmu anda | 32.02 s | 9.3 MB | -17.4 LUFS | -2.9 dBTP | none |
| T14 Cipta identiti anda | 32.00 s | 12.9 MB | -19.3 LUFS | -2.2 dBTP | none |
| T15 Ilmu membawa ganjaran | 32.00 s | 20.2 MB | -18.2 LUFS | -3.3 dBTP | none |
| T16 Di sebalik ufuk | 33.00 s | 30.0 MB | -16.7 LUFS | -2.1 dBTP | none |
| T17 Bilik darjah telah berubah | 34.01 s | 20.3 MB | -18.7 LUFS | -3.1 dBTP | none |
| T18 Satu misi sehari | 31.02 s | 25.0 MB | -19.0 LUFS | -2.8 dBTP | none |
| T19 Komuniti pengembara | 34.01 s | 19.3 MB | -18.7 LUFS | -3.2 dBTP | none |
| T20 Pengembaraan melangkaui bilik darjah | 40.00 s | 29.2 MB | -17.3 LUFS | -3.5 dBTP | none |

All ten are 1080 × 1920, 30 fps, H.264 (yuv420p) with AAC audio, 31–40 s (the brief: 25–40 s). Half-size previews
were checked at the middle of every voice line and at each scene; what that found was fixed (a subtitle over an
answer in video 11, labels over the boss question in videos 12 and 19 and over duel answers in video 13, the level-up
results raised above the subtitles in videos 15, 17 and 20, the letterbox of the win cutscene zoomed out of video 15).
The voice is in the mix: in the speech band (300–3400 Hz), stretches with a voice line measure 1.5 to 11 dB louder
than the gap after them (videos 11, 13, 18 and 20), with the music dipped under the voice.

**Exports:**
```
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-11-pengembaraan-bermula.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-12-lebih-kuat-bersama.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-13-uji-ilmu-anda.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-14-cipta-identiti-anda.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-15-ilmu-membawa-ganjaran.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-16-di-sebalik-ufuk.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-17-bilik-darjah-telah-berubah.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-18-satu-misi-sehari.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-19-komuniti-pengembara.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-20-pengembaraan-melangkaui-bilik-darjah.mp4
```
The same files are in `exports\instagram`, `youtube-shorts` and `threads`.

**Limits:**
- **Not listened to.** The mix was measured, not heard. Watch each video once with sound on before posting.
- **Malay review.** The voice-over, headlines, labels and captions need a native speaker's check before posting.
- **Malay only.** The brief is in English; these are Malay, as the owner asked. English versions would need an
  English voice and copy (the compositions take the words from `TT3`, so the footage and timing can stay).
- **English inside the game:** most questions and explanations are in English (the question bank is written in
  English); the menus are Malay.
- **AI voice, so label it** when posting (TikTok "AI-generated content", Instagram "AI info", YouTube "Altered or
  synthetic content"). No AI-generated images or video.
- **Edge read-aloud service:** as for videos 1–10, the voice comes from Edge's free read-aloud service (`--edge`);
  with an Azure Speech key, `node source/voiceover/tts.mjs --data=tt3.json` regenerates it through the paid service.
- **A game bug seen while filming (not fixed here):** tapping another player's name tag to open the player card
  also seems to move your own hero there. The name tag is an HTML button over the 3D view
  (`src/world3d/OtherPlayers.tsx`), and the ground's tap-to-move (`onPointerDown` in `src/world3d/World3D.tsx`)
  appears to receive the same tap. In video 19 Aina walks in the background while the card is open.

## 11. TikTok series 4: videos 21–30 (added 2026-12-13)
The owner's fourth brief, "EDUVENTURE — Video prompts 21–30": ten 9:16 videos, 25–40 s (video 22 exactly 30 s,
video 30 40 s), the real logo, characters and interface, nothing invented, one character whose look never changes,
in Malay with a Malay voice-over ("make sure to make the video in malay and also have malay voicevover"). Posted on
days 41–59. The plan, what each claim rests on and the timings are in `storyboards/tiktok-series-4.md`; captions,
pinned comments and hashtags in `captions/tiktok-series-4.md`.

**How it was made:**
- **Footage:** recorded on 13 Dec 2026 from the game's Malay interface by `source/recording/tt-v21-hero.capture.ts`,
  one run of 31.8 minutes: a new player, Sofea, from the loading screen through sign-up, the creator and Tok Rowan's
  first quest; then, after a few battles and building her island and its lumber camp off camera, an ordinary session
  (open the game, a walk, two battles, the boat to her island, 2 wood collected after 20 real minutes, her friend
  Danial coming by to wave); then the camera pulling away, and the same hero on a computer and on a phone-sized
  window held sideways. Sofea and Danial are 15-year-old test accounts approved by the owner's admin account as
  their parent so they could be friends; the link was removed after. Shared filming helpers moved into
  `source/recording/guardian.ts`, `island.ts` and `touch.ts`. Also used: the live website (`tt-site-*`), video 13's
  duel (its real science question) and the 21 Nov 2026 clips as the "before" in video 26. The older aerial of
  Greenhaven was dropped, as it shows other players' characters. Recordings are git-ignored.
- **No AI pictures or video.** The drawn pieces are effects around real recordings: a glowing particle that opens
  onto the game, a screen that zooms in, the roadmap page, code and test output (copied as written), a 5-second
  countdown, the myth card, a notebook page that turns, device frames and a fade (`source/components/TikTok4.tsx`).
- **Malay voice-over:** Microsoft's Malaysian neural voice Osman, generated by
  `node source/voiceover/tts.mjs --edge --data=tt4.json` into `assets/audio/vo/tt4/`; burnt in as subtitles.
- **Compositions:** `source/compositions/TikTokSeries4.tsx` (`T21-Discover` … `T30-Official`), words in `TT4`
  (`source/tiktok/copy.ts`).
- **Rendering:** `node source/render-all.mjs T21 T22 T23 T24 T25 T26 T27 T28 T29 T30`.

**What the brief asked not to claim, and how it's kept:** video 24 shows one session and says "an ordinary day"
(no daily login, no schedule); video 26 shows only dated, checkable facts (the roadmap, 469 commits and the
898-test run on 13 Dec 2026) and never says "team"; video 27 doesn't claim that progress syncs between devices, and
its phone footage is the web build in a phone-sized window (said in the storyboard); no player counts, reviews or
safety claims anywhere.

**Checks (all passed, 2026-12-13):**

| Video | Length | Size | Loudness | True peak | Black frames |
|---|---|---|---|---|---|
| T21 Apa yang akan anda temui | 33.00 s | 29.9 MB | -18.3 LUFS | -2.4 dBTP | none |
| T22 30 saat dalam EDUVENTURE | 30.02 s | 28.1 MB | -17.8 LUFS | -2.4 dBTP | none |
| T23 Boleh anda jawab | 30.02 s | 13.1 MB | -17.3 LUFS | -3.2 dBTP | none |
| T24 Sehari dalam EDUVENTURE | 39.02 s | 30.5 MB | -18.6 LUFS | -0.8 dBTP | none |
| T25 Lebih daripada permainan | 38.02 s | 26.1 MB | -19.1 LUFS | -1.8 dBTP | none |
| T26 Dari idea ke MMORPG | 38.02 s | 20.3 MB | -18.7 LUFS | -2.6 dBTP | none |
| T27 Satu dunia, dua cara | 33.00 s | 23.9 MB | -17.5 LUFS | -3.9 dBTP | none |
| T28 Mitos lawan realiti | 33.02 s | 25.9 MB | -17.3 LUFS | -1.5 dBTP | none |
| T29 5 minit pertama | 39.02 s | 24.5 MB | -19.1 LUFS | -3.7 dBTP | none |
| T30 Video rasmi | 40.00 s | 34.6 MB | -17.1 LUFS | -2.0 dBTP | none |

All ten are 1080 × 1920, 30 fps, H.264 (yuv420p) with AAC audio, within each video's length in the brief (video
22's 30.02 s and video 23's are the AAC audio's last frame). Half-size previews were checked at the middle of every voice
line and at each scene; what that found was fixed (the older aerial with other players' characters replaced; "Naik
tahap!" and the maths answer box moved clear of the subtitles; the two devices in video 27 rearranged so the
subtitles don't cover the phone; video 23's answer label moved off the duel's header; three cuts that ran past the
end of their clip). Three voice lines were moved so no subtitle is cut off by an end card (video 24 became 39 s).
The voice is in the mix: in the speech band (300–3400 Hz), stretches with a voice line measure 3.0 to 12.6 dB
louder than the gap after them (videos 21, 23, 25, 29 and 30).

**Exports:**
```
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-21-apa-yang-akan-anda-temui.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-22-30-saat-dalam-eduventure.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-23-boleh-anda-jawab.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-24-sehari-dalam-eduventure.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-25-lebih-daripada-permainan.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-26-dari-idea-ke-mmorpg.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-27-satu-dunia-dua-cara.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-28-mitos-lawan-realiti.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-29-5-minit-pertama.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-30-video-rasmi.mp4
```
The same files are in `exports\instagram`, `youtube-shorts` and `threads`.

**Limits:**
- **Not listened to.** The mix was measured, not heard. Watch each video once with sound on before posting.
- **Malay review.** The voice-over, headlines, labels and captions need a native speaker's check before posting.
- **Malay only.** The brief is in English; these are Malay, as the owner asked. English versions would need an
  English voice and copy (the words come from `TT4`, so the footage and timing can stay).
- **Video 23's question is shown in English**, as the game shows it (the question bank's text); the voice reads it
  in Malay. The question (`lsec-sci-015`) is still "in review" (`content/questions/batch-02.json`): it was served
  in the duel because the live project lets players see draft questions (`app_settings.allow_draft_questions`).
  No person has approved it yet. Approving it in `/admin` before posting video 23 would make the "real question"
  also a reviewed one.
- **Phone footage** is the web build in a phone-sized window, not a recording from a physical Android phone.
- **Video 26's numbers are dated** (13 Dec 2026) and will age; the labels say the date.

## 12. TikTok series 5: videos 31–40 (added 2026-12-13)
The owner's fifth brief, "EDUVENTURE — Video generation prompts 31–40": ten 9:16 videos (1080 × 1920, 30 fps,
30–45 s), the real logo, characters, interface and footage, nothing invented (no mechanics, screenshots,
testimonials or statistics), one character design throughout, and an existing feature in place of any that isn't
built. In Malay with a Malay voice-over ("make sure to make the video in malay and voiceover"). Posted on days
61–79. The plan, what each claim rests on and the timings are in `storyboards/tiktok-series-5.md`; captions,
pinned comments and hashtags in `captions/tiktok-series-5.md`.

**How it was made:**
- **Footage:** recorded on 13 Dec 2026 from the game's Malay interface by `source/recording/tt-v31-hana.capture.ts`,
  one run of 29.6 minutes against the live Supabase project and room server: one hero, Hana, in battles (six
  real questions), building her island in order (empty, a pondok and path, the lumber camp, 2 wood after 20 real
  minutes, the camp's upgrade, plants and lamps, the wau stand, congkak table, rambutan tree and Guardian trophy),
  the weather turning from clear to rain at one spot, adding her friend Ravi by code, beating the Guardian with him,
  a friend duel against him (both screens), the Arena page, her journal and the feedback form (filled in, never
  sent). Hana and Ravi are 15-year-old test accounts approved by the owner's admin account as their parent so they
  could be friends; the link was removed after. The duel helper moved into `source/recording/duel.ts`. One shot
  failed (`tt-v35-battle-3`) and isn't used. Recordings are git-ignored.
- **No AI pictures or video.** The drawn pieces are effects around real recordings: a big number, the subject
  board, the showdown title, a dimmer and a blur over friend codes (`source/components/TikTok5.tsx`,
  `HideCodes` in the compositions). The rain sound is an original ambience made for this series
  (`assets/audio/sfx/rain.ogg`).
- **Malay voice-over:** Microsoft's Malaysian neural voice Osman, generated by
  `node source/voiceover/tts.mjs --edge --data=tt5.json` into `assets/audio/vo/tt5/`; burnt in as subtitles.
- **Compositions:** `source/compositions/TikTokSeries5.tsx` (`T31-Choose` … `T40-NewEra`), words in `TT5`
  (`source/tiktok/copy.ts`).
- **Rendering:** `node source/render-all.mjs T31 T32 T33 T34 T35 T36 T37 T38 T39 T40`.

**What the brief asked, and what changed to keep it true:**
- **Video 33, real weather only:** the game's own weather cycle; for the match cut the recording asks for the next
  state at the same spot with the game's `?weather=` switch, and the game fades it in as it does on its own.
- **Video 34, genuine progression:** one island built in one session, in order, from her own gold and materials.
  A kampung house was tried last but didn't fit at the island's edge, so it isn't shown or claimed. The camp's
  level 2 adds only one log to its pile, too small to see, so the upgrade is shown as the game reports it
  ("Dinaik taraf ke tahap 2!", 6 → 8 wood an hour) instead of a before/after of the model.
- **Video 35, verified questions, not four subjects if not built:** general knowledge isn't offered to a
  lower-secondary player, so round 4 is a bonus science question and the voice says so ("matematik, sains, bahasa
  Inggeris, dan satu soalan bonus"). The four are `lsec-math-050`, `lsec-sci-004`, `lsec-lang-002` and
  `lsec-sci-018`; each answer label appears when the game shows "Betul!".
- **Video 36, no real people's codes:** both test accounts' friend codes, and the typed code, are blurred.
- **Video 38, no tournament or prize claims:** a friend duel (3 lives each; it changes no rating) and the Arena as
  it is: a title, weekly points and an empty weekly leaderboard.
- **Video 39, open / beta stated clearly:** "terbuka kepada semua, percuma, dan masih dibangunkan" on screen and in
  the voice; no early-access offer.
- **Video 40, browser plus Android:** the phone shot is the web build in a phone-sized window held sideways, not a
  recording from a physical Android phone (said in the storyboard).

**Checks (all passed, 2026-12-13):**

| Video | Length | Size | Loudness | True peak | Black frames |
|---|---|---|---|---|---|
| T31 Pilih pengembaraan anda | 38.02 s | 38.3 MB | -18.6 LUFS | -2.0 dBTP | none |
| T32 5 perkara untuk pengembara baharu | 44.01 s | 34.6 MB | -17.6 LUFS | -1.2 dBTP | none |
| T33 Dunia yang hidup | 33.00 s | 31.7 MB | -19.5 LUFS | -1.9 dBTP | none |
| T34 Dari pulau kosong | 38.02 s | 33.9 MB | -18.9 LUFS | -3.2 dBTP | none |
| T35 Subjek paling hebat | 38.02 s | 22.5 MB | -17.6 LUFS | -2.3 dBTP | none |
| T36 Bawa kawan anda | 37.01 s | 25.5 MB | -19.1 LUFS | -2.1 dBTP | none |
| T37 Butiran yang terlepas | 37.01 s | 32.5 MB | -16.7 LUFS | -1.4 dBTP | none |
| T38 Pertarungan ilmu | 40.00 s | 12.8 MB | -17.5 LUFS | -2.5 dBTP | none |
| T39 Jemputan komuniti | 38.02 s | 21.2 MB | -18.3 LUFS | -3.3 dBTP | none |
| T40 Era baharu | 45.01 s | 35.6 MB | -17.1 LUFS | -1.1 dBTP | none |

All ten are 1080 × 1920, 30 fps, H.264 (yuv420p) with AAC audio, 33–45 s. Half-size previews were checked at the
middle of every voice line and at each scene, twice; what that found was fixed (battle options under labels and the
countdown, a friend's name and the pondok hidden by headlines, a "wrong answer" shot that showed a right one, the
duel's "Anda menang!" missed, two labels too long, the friend codes). The voice check found that the music track of
videos 35 and 38 started past or near its end (Plains Stage is 57.6 s; video 38 had no music at all, video 35 lost
it after 17.6 s); both start earlier now and were rendered again, and `render-all.mjs` now fails any video with a
silence of 1 s or more before its last 2 s.
The music drops to 30% (−10.5 dB) under every voice line. In the speech band (300–3400 Hz) the lines measure
−4.8 to +9.7 dB against the gap after them; where only music follows (video 34), that puts the voice about 8.5 dB above
the dipped music. The low readings are gaps with a sound effect or the end card's closing sting.

**Exports:**
```
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-31-pilih-pengembaraan-anda.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-32-5-perkara-untuk-pengembara-baharu.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-33-dunia-yang-hidup.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-34-dari-pulau-kosong.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-35-subjek-paling-hebat.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-36-bawa-kawan-anda.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-37-butiran-yang-terlepas.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-38-pertarungan-ilmu.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-39-jemputan-komuniti.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-40-era-baharu.mp4
```
The same files are in `exports\instagram`, `youtube-shorts` and `threads`.

**Limits:**
- **Not listened to.** The mix was measured, not heard. Watch each video once with sound on before posting.
- **Malay review.** The voice-over, headlines, labels and captions need a native speaker's check before posting.
- **Questions in review.** The five questions on screen (`lsec-math-050`, `lsec-sci-004`, `lsec-lang-002`,
  `lsec-sci-018` and video 37's `lsec-sci-031`) are still "in review": they were served because the live project
  lets players see draft questions (`app_settings.allow_draft_questions`). Approve them in `/admin` before posting
  videos 35 and 37.
- **Phone footage** is the web build in a phone-sized window, not a recording from a physical Android phone.
- **Video 27 (series 4)** starts the same 57.6 s track at 0:30, so its music ends 27.6 s in, about 5 s before the
  end. Other sound covers the rest (it passes the new silence check); it wasn't changed.

## 13. TikTok series 6: videos 41–50 (added 2026-12-14)
The owner's sixth brief, "EDUVENTURE AI Video Prompts 41–50": ten 9:16 videos (1080 × 1920, 30 fps, 30–60 s) on
cinematic storytelling, gameplay, engagement, learning and the brand, with authentic footage only (no fake buttons,
menus or loading screens), no fake testimonials or statistics, concepts labelled as future and features shown only
if implemented. In Malay with a Malay voice-over ("make sure to make it in malay language and make sure to have
voiceover too"). Posted on days 81–99. The plan, what each claim rests on and the timings are in
`storyboards/tiktok-series-6.md`; captions, pinned comments and hashtags in `captions/tiktok-series-6.md`.

**How it was made:**
- **Footage:** recorded on 13 Dec 2026 from the game's Malay interface by
  `source/recording/tt-v41-aisyah.capture.ts`, against the live Supabase project: one new hero, Aisyah (a
  15-year-old test account), from the live website ("Main percuma", the live loading screen and welcome page) and
  the "Teroka Dunia" page through sign-up and the character creator to her first steps, Tok Rowan, three battles
  and a level-up, aerial and orbit shots, the Greenhaven Guardian alone (four rounds), the four subject islands
  (a glide and a battle on each) and building a pondok and a stone path on her island. The first run (16.0 min)
  passed, but the Guardian fight stalled the encoder part-way (only its first 32 s are usable; video 49's question
  comes from there) and the creator lost its preview off-screen, so both shots were filmed again in a second run
  (16.3 min, `TT_ONLY=tt-v42-boss,tt-v46-creator`, a second identical "Aisyah" account) with the machine idle and
  the creator page zoomed out to 70%. The recording now draws a pointer (headless browsers show none), and logs
  every question answered on camera with its shot and time (`assets/recordings/tt-v41-questions.json`).
  Recordings are git-ignored.
- **No AI pictures or video.** The drawn pieces are effects around real recordings: the study desk (from video
  17) in place of a student, floating subject symbols over the island shots, a quiz card and countdown, the
  "in the game now / planned" tags (`source/components/TikTok6.tsx`).
- **Malay voice-over:** Microsoft's Malaysian neural voice Osman, generated by
  `node source/voiceover/tts.mjs --edge --data=tt6.json` into `assets/audio/vo/tt6/`; burnt in as subtitles.
- **Compositions:** `source/compositions/TikTokSeries6.tsx` (`T41-World` … `T50-BrandFilm`), words in `TT6`
  (`source/tiktok/copy.ts`).
- **Rendering:** `node source/render-all.mjs T41 T42 T43 T44 T45 T46 T47 T48 T49 T50`.

**What the brief asked, and what changed to keep it true:**
- **"Student studying" scenes (videos 42, 45, 50):** no live-action or AI people; the drawn desk opens into the game.
- **Video 42, many subjects:** one real Guardian fight, round by round as the game names them (Matematik, Sains,
  Hikmah, Akhir), with each subject's island between; the game's own card names the boss and the round.
- **Video 43, no fake screens:** the live website, its real "Main percuma" button and the live loading screen,
  then sign-up, the creator and the world from the local build of the same code.
- **Video 44, rewards only if supported:** the server's own result panel (+80 XP, +32 gold, "Naik tahap!").
- **Video 46, customization only if implemented:** the creator's real tabs, all free, and her island.
- **Video 48, proposed features distinguished:** each stretch carries a tag. Playing together, the co-op Guardian
  and friend duels (series 5's Hana and Ravi) and the five open regions are tagged "in the game now"; the seven
  regions the game's "Teroka Dunia" page marks "Dibuka dalam Fasa N" are the planned part. Because that page lists
  open and planned regions together, the tag says what counts as planned ('DIRANCANG = "DIBUKA DALAM FASA …"').
  No concept art.
- **Video 49, a verified question:** `lsec-sci-015` (chemical change), translated on a card labelled as a
  translation of a real game question; the answer and reason are the game's own reveal in the footage.
- **Labels kept off the answer options.** Labels and headlines that hid a battle's options or a reward were removed
  or moved, or the footage was raised (videos 41, 42, 43, 45 and 48). Video 49's card and countdown sit over the
  question's frame, held and dimmed from before Aisyah answers.

**Checks (all passed, 2026-12-14):**

| Video | Length | Size | Loudness | True peak | Black frames |
|---|---|---|---|---|---|
| T41 Dunia sedang menanti anda | 45.01 s | 39.5 MB | -17.9 LUFS | -3.1 dBTP | none |
| T42 Satu permainan, pelbagai subjek | 40.00 s | 25.9 MB | -17.6 LUFS | -2.5 dBTP | none |
| T43 Apa berlaku bila anda masuk EDUVENTURE? | 50.01 s | 34.9 MB | -18.6 LUFS | -3.4 dBTP | none |
| T44 Tingkatkan ilmu anda | 35.01 s | 27.0 MB | -17.4 LUFS | -3.2 dBTP | none |
| T45 Belajar sambil bermain | 40.00 s | 30.5 MB | -19.0 LUFS | -3.2 dBTP | none |
| T46 Bina pengembaraan anda sendiri | 40.00 s | 30.2 MB | -16.9 LUFS | -1.7 dBTP | none |
| T47 3 sebab untuk mencuba EDUVENTURE | 35.01 s | 27.5 MB | -17.6 LUFS | -1.0 dBTP | none |
| T48 Sekilas masa depan EDUVENTURE | 50.01 s | 38.7 MB | -17.9 LUFS | -2.6 dBTP | none |
| T49 Boleh anda jawab soalan ini? | 30.02 s | 12.2 MB | -17.4 LUFS | -2.3 dBTP | none |
| T50 Filem rasmi jenama | 60.01 s | 42.8 MB | -16.8 LUFS | -2.0 dBTP | none |

All ten are 1080 × 1920, 30 fps, H.264 (yuv420p) with AAC audio, 30–60 s, with no silence. Half-size previews were
checked at the middle of every voice line and at each scene, twice, and stills of the final files once more; what
that found was fixed (labels over battle options, rewards in TikTok's bottom bar, a headline under a tag, cuts that
ran past the end of their recording, a blank sky in video 43, a "Main sekarang" label where the website says "Main
percuma", the pondok line heard over sailing, a quiz frame that showed the question's gradient instead of the card,
video 49's title too wide). The renderer's browser crashed on six frames of video 42 (1059–1061, 1131–1133); Remotion
rendered them again, and they match the frames around them.
The music drops to 30% (−10.5 dB) under every voice line. Measured from the source files at the mix's volumes, in
the speech band (300–3400 Hz), every line is 5.6 to 21.9 dB above the music under it (series 5's line-against-gap
reading, −4.9 to +9.8 dB, is low only where the gap holds a sound effect or the end card's closing sting).

**Exports:**
```
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-41-dunia-sedang-menanti.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-42-satu-permainan-pelbagai-subjek.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-43-masuk-eduventure.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-44-tingkatkan-ilmu-anda.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-45-belajar-sambil-bermain.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-46-bina-pengembaraan-anda.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-47-3-sebab-mencuba-eduventure.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-48-masa-depan-eduventure.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-49-boleh-anda-jawab-soalan-ini.mp4
C:\dev\eduventure\marketing\eduventure-campaign\exports\tiktok\eduventure-tiktok-50-filem-rasmi-jenama.mp4
```
The same files are in `exports\instagram`, `youtube-shorts` and `threads`.

**Limits:**
- **Not listened to.** The mix was measured, not heard. Watch each video once with sound on before posting.
- **Malay review.** The voice-over, headlines, labels and captions need a native speaker's check before posting.
- **Questions in review.** Every question on screen is still "in review" (served because the live project lets
  players see draft questions). Video 49 is built on `lsec-sci-015`: approve it in `/admin` before posting video 49.
  The other answered questions are listed with their shot and time in `assets/recordings/tt-v41-questions.json`.
- **Video 48's "playing together" footage** is series 5's Hana and Ravi, not Aisyah (she has no friend on camera).
- **Video 49's footage** comes from the first run's Guardian fight, of which only the first 32 s are usable.
- **Test accounts** "Aisyah" (two, one per run) stay in the live project, like Hana, Ravi and Sofea before them.
- **Phone footage** is the web build in a phone-sized window, not a recording from a physical phone.
