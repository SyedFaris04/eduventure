# Website redesign: a fantasy MMORPG look (owner approved, 1 Dec 2026)

**Why:** the public site (https://syedfaris04.github.io/eduventure/) should look and feel like a premium fantasy game
website, so visitors get excited, play in the browser, or install the Android app. The owner supplied a master prompt,
a brand prompt, a generated page mockup and a brand sheet (logo, app icon, icons, a blue dragon-cat mascot).

**Owner decisions**
- **Artwork:** use the game's real 3D (heroes, one in a hijab; islands; monsters; the pet) and logo, icons and mascot
  drawn as SVG in the reference's style.
  - Every picture is its own file, so the owner can swap in generated art later, one by one.
  - The two supplied images are references only: about 1000 px wide, with text baked in.
- **The dragon-cat** is the brand mascot: in the hero, beside the logo and in the final call to action. The "knowledge
  pet" content shows the game's real pet, so the site never promises a pet the game doesn't have.
- **Publishing:** build on branch `site-redesign`, show screenshots, and merge or push only after the owner says so.
  For this work, that replaces the standing auto-merge rule.

**Approaches considered**
1. **Chosen:** restyle `site/` in place. It already has the 3D code, English and Malay with a parity test, the APK link
   and QR code, and GitHub Pages publishing.
2. **A new site framework:** loses the reuse of the game's 3D code, the tests and the publishing set-up.
3. **A second page beside the old one:** two pages to keep up.

**Constraints**
- **No new dependencies.** CSS and IntersectionObserver handle reveals and counters; the 3D is the existing
  R3F/drei; the fonts are the game's Fredoka and Nunito.
- **Every word is in `site/copy.ts`**, in English and Malay.
- **Real destinations only.** Play is `play/`, and sign-up is `play/signup`.
  - The APK is `https://github.com/SyedFaris04/eduventure/releases/latest/download/eduventure.apk`; it needs
    Android 7.0 or newer (`minSdkVersion` 24).
  - Privacy is `play/privacy`.
  - There is no Terms page and no social accounts, so neither is shown. There are no `#` links that do nothing.
- **Real numbers only** (checked on the live database, 1 Dec 2026): 630 published questions, 25 subjects, 15
  monsters, 5 bosses, and 6 places (5 islands and My island). No player counts, reviews or online numbers.
- **Multiplayer is live:**
  - other players on islands, emotes, friends with age-safe chat, duels, and the weekly arena;
  - clans and team missions are labelled "coming soon".
- **Screenshots are real.** A script takes them from the game: the world preview for each island, and a guest
  session for the battle, boss, pet, building, creator and Code Academy.
  - Phones play sideways, so the phone mockup is landscape.
- **Performance:**
  - Only the hero uses a big 3D canvas. It loads lazily, stops drawing off screen, and shows a still picture without
    WebGL or when the visitor asks for less motion.
  - The pet and quiz scenes keep their own small canvases, loaded only when near.
  - Images are lazy-loaded JPEG/WebP with set sizes, so nothing jumps.
- **Accessibility:**
  - semantic sections, real headings, visible focus and labelled buttons;
  - contrast passes axe;
  - every animation stops under `prefers-reduced-motion`.
- **Layout:** no sideways scrolling at 320–1440 px; touch targets of 44 px or more; a mobile menu.

**Page, top to bottom**
1. **Navigation:**
   - the logo and "Learn by Playing";
   - links to Features, Worlds, Gameplay, Community and Safety;
   - EN/BM, Play Now and an Android button.

   It's see-through over the hero and turns dark and blurred after scrolling. Phones get a menu button.
2. **Hero:**
   - the eyebrow, "LEARN. EXPLORE. LEVEL UP.", the line and the description;
   - "Play for free" and "Download Android APK", then "Play on Web · Android".
   - On the right, a night 3D scene: a floating island, a glowing crystal, floating books and sparks, four real heroes
     (one in a hijab), the real pet, and the SVG mascot waving.
3. **Numbers that count up once** (reduced motion: shown at once).
4. **"More than a game":** six feature cards in an uneven grid (explore, quests, battles, progression, pet, My island),
   using real screenshots and SVG icons.
5. **"A world built for adventure":** the 6 places, each with an accent colour, a real screenshot and a line; each opens
   the game.
6. **"Your adventure, your journey":** a gallery of real screenshots (a large one plus thumbnails, keyboard
   accessible), labelled as gameplay screenshots.
7. **"Turn knowledge into power":**
   - four subject panels (Maths, Science, Technology with the Code Academy, Languages with the Language Hall), each
     with an example activity;
   - the existing playable three-question demo, restyled.
8. **"Every adventure makes you stronger":**
   - an XP bar marked "Example";
   - the real level titles (Kampung Hero, level 4; Island Explorer, 10; Scholar of the Seas, 15);
   - the real arena titles (Common to Legend);
   - the existing 3D pet evolve demo, restyled.
9. **"Adventure is better together":** what's live, plus what's coming soon.
10. **"Safe for children":** the existing four points, restyled.
11. **"Play anywhere":**
    - a laptop panel with a real screenshot and Play on Web;
    - a sideways phone panel with Download APK, "Android 7.0 or newer", the four install steps, the QR code, and a
      plain note that Android asks before installing apps from outside Google Play.
12. **Final call to action:**
    - "Your next adventure starts here", with the mascot celebrating, Play and Download;
    - "Help us make EDUVENTURE better: use Send feedback in the game's Settings" (the only feedback channel).
13. **Footer:**
    - the logo and tagline;
    - section links;
    - Play and Download;
    - Privacy and Safety.

**Brand files** (SVG in `site/public/branding/`): `logo/` holds the full logo, the wordmark, the symbol and a one-colour
version. Also:
- `favicon.svg`, plus a 180 px PNG touch icon;
- an `og-image.jpg` sharing image (1200 × 630);
- `icons/`: graduation cap, book, trophy, shield, paw, chest, swords, island, crystal, compass, gem;
- `mascot/`: happy, excited, thinking, celebrating, encouraging.

The game and the Android icon get the brand in a later project.

**Tests**
- **Unit:** copy parity (existing), counters (once; instant with reduced motion), the navigation (menu, real links),
  the gallery (choosing a picture), and the existing quiz.
- **`scripts/check-pages.mjs`**, updated:
  - the Play, APK and Privacy links;
  - the language switch and the demo answer;
  - no sideways scroll at 320/360/768/1024/1440 in both languages;
  - images load, and no page errors.
- **axe** on the site.
- **Performance:** measured with Playwright (load timings and transferred bytes), reported as measured.

**Left to the builder:**
- the exact SVG drawings;
- the spacing scale;
- the scene composition;
- the choice of each section's screenshot.
