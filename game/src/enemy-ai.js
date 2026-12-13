// Enemy AI: a utility planner. Each hostile scores every reachable tile and
// every diver it could strike from there, then takes the best plan. Heavy
// attacks (spitter glob, golem slam) are telegraphed a turn ahead in red.
import { classOf } from './unit-classes.js';
import { computeMoveRange, manhattan, terrainAt, hasBulkheadCover } from './grid-and-pathing.js';
import { previewAttack } from './combat-and-preview.js';

function scorePlan(state, enemy, tileX, tileY, target) {
  const spec = classOf(enemy);
  const ghost = { ...enemy, x: tileX, y: tileY };
  const price = previewAttack(state, ghost, target, spec);
  let score = price.damage * (price.hit / 100) * 10;
  if (price.lethal) score += 60;                       // finish a diver
  score += (target.maxHp - target.hp) * 0.6;           // focus the wounded
  if (target.kind === 'welder' || target.kind === 'siphon') score += 4; // hunt combo pieces
  if (terrainAt(state, tileX, tileY) === 'flooded') score -= 7;          // fear the Surge
  if (terrainAt(state, tileX, tileY) === 'mire') score -= 3;
  if (hasBulkheadCover(state, ghost)) score += 3;
  score -= manhattan(enemy.x, enemy.y, tileX, tileY) * 0.4;
  return score;
}

// Returns { moveTo:[x,y], target:unit|null, telegraph:[x,y]|null }
export function planEnemyTurn(state, enemy) {
  const spec = classOf(enemy);
  const divers = state.units.filter((u) => u.side === 'diver' && u.hp > 0);
  const reach = computeMoveRange(state, enemy, enemy.rooted ? 0 : spec.move);
  let best = null;
  for (const key of reach.dist.keys()) {
    const [x, y] = key.split(',').map(Number);
    for (const target of divers) {
      const d = manhattan(x, y, target.x, target.y);
      if (d < spec.minRange || d > spec.maxRange) continue;
      const score = scorePlan(state, enemy, x, y, target);
      if (!best || score > best.score) best = { score, moveTo: [x, y], target };
    }
  }
  if (best) {
    // Spitters and golems wind up a heavy attack instead of striking at once
    // when their target is healthy: the red telegraph is the player's warning.
    const heavyReady = (enemy.kind === 'spitter' || enemy.kind === 'golem') && !enemy.telegraph;
    if (heavyReady && best.target.hp > spec.damage + 4) {
      return { moveTo: best.moveTo, target: null, telegraph: [best.target.x, best.target.y] };
    }
    return { moveTo: best.moveTo, target: best.target, telegraph: null };
  }
  // No shot available: advance toward the nearest diver, avoiding flood.
  let bestTile = [enemy.x, enemy.y], bestScore = -Infinity;
  for (const key of reach.dist.keys()) {
    const [x, y] = key.split(',').map(Number);
    const nearest = Math.min(...divers.map((d) => manhattan(x, y, d.x, d.y)));
    let score = -nearest * 5;
    if (terrainAt(state, x, y) === 'flooded') score -= 8;
    if (score > bestScore) { bestScore = score; bestTile = [x, y]; }
  }
  return { moveTo: bestTile, target: null, telegraph: null };
}

// A telegraphed heavy attack resolves at the start of the enemy phase:
// anyone still standing on the red tile takes the full blow.
export function telegraphWeapon(enemy) {
  const spec = classOf(enemy);
  return { id: 'heavy', damage: spec.damage + 4, hit: 100 };
}
