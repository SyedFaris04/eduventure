# Customise controls (owner approved, 30 Nov 2026)

**Why:** players should be able to set up the game screen themselves, like PUBG Mobile. They move the buttons they
use, resize them, make them see-through, and set how sensitive the joystick and camera are.

**What can be moved and resized** (owner's choice: "controls and buttons"):
- the joystick and the action button;
- the emote (smile) button and the map;
- the Home, Settings and pet buttons.

The hero card, quest list and materials on the left stay where they are, and so do all panels.

**How it works**
- **Settings → Customise controls** opens edit mode. Every movable item is outlined, and a small panel offers:
  - Reset to default;
  - size (50–150%) and transparency (0–70%) sliders for the selected item;
  - Cancel and Save.
- **Moving:** drag an item (or select it and use the arrow keys). Items can't leave the screen.
- **The joystick:** it still floats. The thumb can land anywhere in a 42% × 55% area centred on its spot, so it also
  works on the right for left-handed players.
- **The enlarged map** sits in the middle of the screen once the map has been moved, so it never hangs off an edge.
- **Emotes:** the emote list opens towards the middle of the screen.
- **Two sensitivity sliders in Settings:**
  - joystick sensitivity, 75–200%: how far the stick is pushed to reach full speed;
  - turning speed, 50–200%: the two-finger twist and the right-mouse drag.
- **Saving:** on this device (`localStorage` key `eduventure.controls`). A position is the item's centre as a share of
  the screen, so it survives rotating the phone or changing screen size.
- **No saved layout:** today's layout, exactly.
- **While editing:** the world is paused, and Android's back button cancels.

**Not included:**
- saving the layout to the account;
- several named layouts;
- snapping to a grid;
- moving the hero card or panels.

**Approaches considered:**
1. **Chosen:** each control keeps its own default classes, and a saved spot replaces only its position. The editor
   measures where items are now, so the defaults never need copying into code.
2. **Offsets from today's spots:** these break when the screen size changes.
3. **Fixed preset spots to pick from:** less freedom than the owner asked for.

**Tests:**
- unit tests for the saved layout, the editor (move, size, transparency, reset, cancel, save), joystick sensitivity
  and a moved joystick, the Settings entries, and the back button;
- the landscape browser test opens the editor at 740 × 360, moves the joystick and the map, saves, reloads and checks
  they stayed.
