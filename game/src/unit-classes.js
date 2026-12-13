// Unit classes: the five brass divers and three abyssal hostiles of SALTVOLT.
// Every class has a distinct silhouette key the renderer draws from, two
// abilities with hotkeys and cooldowns, and plain numbers combat reads.

export const DIVER_CLASSES = {
  harpooner: {
    name: 'Harpooner', short: 'HAR', silhouette: 'spear-crest', colour: '#ffb347',
    maxHp: 22, move: 4, minRange: 1, maxRange: 4, damage: 6, hit: 85, initiative: 70,
    blurb: 'Reels prey out of the flood into the kill zone.',
    abilities: [
      { id: 'reel', name: 'Reel In', hotkey: '1', cooldown: 2, minRange: 2, maxRange: 4, damage: 3, hit: 90, target: 'enemy', note: 'Pull target 2 tiles toward you' },
      { id: 'anchor', name: 'Anchor Shot', hotkey: '2', cooldown: 3, minRange: 1, maxRange: 4, damage: 5, hit: 85, target: 'enemy', note: 'Roots target: it cannot move next turn' },
    ],
  },
  welder: {
    name: 'Arc-Welder', short: 'ARC', silhouette: 'dual-coil', colour: '#57e6ff',
    maxHp: 18, move: 4, minRange: 1, maxRange: 3, damage: 5, hit: 90, initiative: 60,
    blurb: 'Turns every connected puddle into one live wire.',
    abilities: [
      { id: 'surge', name: 'Surge Chain', hotkey: '1', cooldown: 3, minRange: 1, maxRange: 4, damage: 6, hit: 95, target: 'enemy', note: 'Chains through connected flooded tiles' },
      { id: 'weld', name: 'Weld Cover', hotkey: '2', cooldown: 2, minRange: 0, maxRange: 3, damage: 0, hit: 100, target: 'ally', note: 'Ally gains a 6-point brass shield' },
    ],
  },
  dredger: {
    name: 'Dredger', short: 'DRG', silhouette: 'diving-bell', colour: '#ff8a5c',
    maxHp: 28, move: 3, minRange: 1, maxRange: 1, damage: 8, hit: 80, initiative: 40,
    blurb: 'A walking diving bell. Bulkheads are his second weapon.',
    abilities: [
      { id: 'charge', name: 'Depth Charge', hotkey: '1', cooldown: 3, minRange: 1, maxRange: 3, damage: 4, hit: 90, target: 'tile', note: 'Blast cross: knockback 1, crush +3' },
      { id: 'brace', name: 'Brace', hotkey: '2', cooldown: 2, minRange: 0, maxRange: 0, damage: 0, hit: 100, target: 'self', note: 'Armour +3 and counterattacks until next turn' },
    ],
  },
  scout: {
    name: 'Sonar-Scout', short: 'SON', silhouette: 'dish-helm', colour: '#9dff8a',
    maxHp: 16, move: 6, minRange: 1, maxRange: 3, damage: 4, hit: 95, initiative: 90,
    blurb: 'Pings the dark so every harpoon lands true.',
    abilities: [
      { id: 'ping', name: 'Sonar Ping', hotkey: '1', cooldown: 2, minRange: 1, maxRange: 5, damage: 1, hit: 100, target: 'enemy', note: 'Marked: +20% to be hit, no dodge' },
      { id: 'swap', name: 'Slipstream Swap', hotkey: '2', cooldown: 3, minRange: 1, maxRange: 4, damage: 0, hit: 100, target: 'ally', note: 'Swap places with an ally' },
    ],
  },
  siphon: {
    name: 'Siphon', short: 'SIP', silhouette: 'glass-tank', colour: '#c792ff',
    maxHp: 18, move: 4, minRange: 1, maxRange: 3, damage: 4, hit: 90, initiative: 55,
    blurb: 'Floods the deck, then drinks what the water weakens.',
    abilities: [
      { id: 'flood', name: 'Flood Deck', hotkey: '1', cooldown: 3, minRange: 0, maxRange: 4, damage: 0, hit: 100, target: 'tile', note: 'Floods a 3x3 patch: it conducts Surge' },
      { id: 'leech', name: 'Leech', hotkey: '2', cooldown: 2, minRange: 1, maxRange: 3, damage: 5, hit: 90, target: 'enemy', note: 'Damage dealt returns as healing' },
    ],
  },
};

export const ENEMY_CLASSES = {
  crab: {
    name: 'Skitter-Crab', short: 'CRB', silhouette: 'crab', colour: '#ff5c7a',
    maxHp: 14, move: 4, minRange: 1, maxRange: 1, damage: 5, hit: 80, initiative: 65,
    blurb: 'Fast claws. Dodges well on dry deck, poorly in mire.',
  },
  spitter: {
    name: 'Silt-Spitter', short: 'SPT', silhouette: 'spitter', colour: '#b6ff5c',
    maxHp: 12, move: 3, minRange: 2, maxRange: 4, damage: 5, hit: 75, initiative: 50,
    blurb: 'Telegraphs a heavy silt glob one turn ahead.',
  },
  golem: {
    name: 'Barnacle-Golem', short: 'GLM', silhouette: 'golem', colour: '#ffcf5c',
    maxHp: 30, move: 2, minRange: 1, maxRange: 1, damage: 9, hit: 70, initiative: 30,
    blurb: 'Slow siege beast. Its slam is telegraphed in red.',
  },
};

export function classOf(unit) {
  return unit.side === 'diver' ? DIVER_CLASSES[unit.kind] : ENEMY_CLASSES[unit.kind];
}

let nextUnitId = 1;
export function makeUnit(side, kind, x, y) {
  const spec = side === 'diver' ? DIVER_CLASSES[kind] : ENEMY_CLASSES[kind];
  return {
    id: nextUnitId++, side, kind, x, y,
    hp: spec.maxHp, maxHp: spec.maxHp, shield: 0,
    moved: false, acted: false, cooldowns: [0, 0],
    marked: false, rooted: false, braced: false, telegraph: null,
    flash: 0, lungeX: 0, lungeY: 0,
  };
}
export function resetUnitIds() { nextUnitId = 1; }
export function isAlive(unit) { return unit.hp > 0; }
