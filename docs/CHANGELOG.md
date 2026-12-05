# Changelog

Changes players, parents, teachers or the owner can notice, newest first. The full history of each session is in
[TRACKER.md](TRACKER.md); the reasons are in [decisions.md](decisions.md).

## 5 December 2026: Phase 1 (reliability and public readiness)

### Added
- **Terms of use** at `/terms`, in English and Malay. It's linked beside Privacy in the game and in the website footer
  (decision #87).
- **Player numbers in `/admin`** for the owner: real players day by day, with test accounts left out (decision #85).
- **A daily clean-up** that deletes friend messages older than 30 days (decision #86).
- **A repeatable security check,** `tests/sql/security-ok.sql`, and a release checklist with a real-phone test.
- **`/admin` lesson review:** a "Publish unit" button, and a count of published lessons.

### Changed
- **Only reviewed content reaches players:** the owner published all 144 lessons, and the draft switch is off.
- **The privacy page** now covers friends, friend chat, the arena leaderboard, island visits, the room server, the time
  zone and the owner's totals.
- **Accounts made by automated tests are marked,** so they can be left out of counts (decision #84).
- **World Settings on a sideways phone** shows three columns. The camera-turning speed moved beside the other
  controls.

### Fixed
- **The Journal's missions:** on a sideways phone, a festival's missions made the panel shrink to an unreadable size.
  The lists now page three at a time.
- **The festival chip in the world:** its spoken name now starts with the words it shows (accessibility).
- **World Settings** shrank to a third of its size on small phones with a large font.
- **The welcome page** crashed if its 3D hero failed to download (a patchy network, or a tab left open across a
  release). The page now keeps working without the hero.
