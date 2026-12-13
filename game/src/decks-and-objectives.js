// Decks and objectives: three flooded Art Deco decks of rising difficulty.
// A deck ends when every hostile is defeated; the last deck ends the game.
import { parseDeckRows } from './grid-and-pathing.js';

export const DECKS = [
  {
    name: 'DECK 1 — THE BALLROOM',
    objective: 'Defeat all hostiles. Flood, reel, surge, crush.',
    rows: [
      '....#.....',
      '..~~..#...',
      '.~~~~..m..',
      '..~~.#....',
      '....#..~~.',
      '.m...#~~~~',
      '...~~..#..',
      '.....O....',
    ],
    divers: [['harpooner', 1, 3], ['welder', 1, 5], ['dredger', 2, 4], ['scout', 0, 2], ['siphon', 0, 6]],
    enemies: [['crab', 7, 2], ['spitter', 8, 4], ['crab', 6, 6], ['spitter', 9, 1], ['crab', 8, 7]],
  },
  {
    name: 'DECK 2 — THE ENGINE GALLERY',
    objective: 'Defeat all hostiles. Mind the golem slam telegraph.',
    rows: [
      '..#...~~..',
      '..#..~~~~.',
      '.mm.#..~~.',
      '....#.....',
      '.~~.#.mm..',
      '~~~~#.....',
      '..#....O..',
      '..#..~~...',
    ],
    divers: [['harpooner', 0, 3], ['welder', 1, 5], ['dredger', 1, 4], ['scout', 0, 1], ['siphon', 1, 6]],
    enemies: [['crab', 6, 1], ['spitter', 9, 3], ['golem', 7, 5], ['crab', 8, 6], ['spitter', 6, 7], ['crab', 9, 0]],
  },
  {
    name: 'DECK 3 — THE CAPTAIN\'S VAULT',
    objective: 'Defeat all hostiles. Two golems guard the vault.',
    rows: [
      '...#..~~..',
      '.m.#.~~~~.',
      '...#..~~#.',
      '.~~...m...',
      '.~~~~.#...',
      '...#..mm..',
      '.O.#......',
      '...#..~~..',
    ],
    divers: [['harpooner', 1, 3], ['welder', 0, 5], ['dredger', 2, 4], ['scout', 0, 2], ['siphon', 1, 6]],
    enemies: [['golem', 7, 2], ['spitter', 9, 4], ['crab', 6, 6], ['golem', 8, 6], ['spitter', 9, 0], ['crab', 5, 1], ['crab', 9, 7]],
  },
];

export function deckTiles(index) { return parseDeckRows(DECKS[index].rows); }
