[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600) [![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/savanastigmata-sys/saltvolt-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600) [![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/savanastigmata-sys/saltvolt-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

# SALTVOLT — Turn-Based Tactics

Brass salvage divers vs bioluminescent abyssal creatures on flooded Art Deco
ship decks. A complete turn-based tactics game in static files: no network,
no libraries, keyboard + mouse, three decks that end.

**Bounty:** https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` statically).

- **Click a diver** to select. **Blue tiles** are its move range (path preview
  on hover); **red wash** is enemy threat next turn. Click blue to move,
  **U** undoes the move before you act.
- **Hover an enemy** to price the shot first: the preview card shows
  **DMG / HIT %** and every terrain modifier (bulkhead cover −15%, mire drag,
  crab dodge, marked +20%, flooded surge bonus). Click to commit, or arm
  **Attack [A]** / abilities **[1] [2]** from the panel.
- **Tab** cycles divers, **Space** ends the turn, **R** restarts the deck,
  arrow keys + Enter drive the cursor without a mouse.
- Enemy heavy attacks are **telegraphed in red** a turn ahead — move off the
  tile or eat the slam. Misses always name their reason.

## The combo

Positioning is the weapon. **Siphon** floods a 3×3 patch → **Harpooner**
reels a hostile into the water → **Arc-Welder** Surge-Chains every enemy
standing in the connected flood → **Dredger** depth-charges survivors into a
bulkhead (**CRUSH +3**) or a hull breach (gone). **Sonar-Scout** pings targets
marked (+20% to be hit, no dodge) and slipstream-swaps allies out of danger.

Five diver classes with distinct silhouettes (spear-crest, dual-coil, diving
bell, dish helm, glass tank), three abyssal enemy types (Skitter-Crab,
Silt-Spitter, Barnacle-Golem), terrain that changes the plan (dry deck,
conducting flood, bulkhead cover, silt mire, hull breach), a utility-planner
enemy AI, WebAudio synth SFX, localStorage campaign save, and a seeded RNG
(`?seed=`) so a battle replays exactly. Screenshot states are real renders:
`?shot=cover|surge|enemy|secured`.

## Layout

- `main.ts` — copies `game/` + `screenshots/` to the output dir, writes the dossier.
- `vendor/makefun-game.ts` — kit library, unchanged.
- `game/src/` — one job per file: `grid-and-pathing`, `unit-classes`,
  `combat-and-preview`, `enemy-ai`, `decks-and-objectives`, `render-board`,
  `render-units`, `hud-and-turn-order`, `audio-synth`, `save-deck`, `main-game`.
- `screenshots/` — 01 cover, 02 surge chain, 03 enemy turn feedback, 04 deck secured.

MIT licensed. Original art, names and music-free synth sound, drawn in code.

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600) [![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/savanastigmata-sys/saltvolt-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600) [![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/savanastigmata-sys/saltvolt-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
