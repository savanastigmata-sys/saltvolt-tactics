// Combat and preview: one function prices every attack before it happens, so
// the preview card, the AI and the resolution can never disagree. Misses
// always carry a named reason: dodge, mire drag, or bulkhead cover.
import { classOf } from './unit-classes.js';
import { terrainAt, hasBulkheadCover, connectedFloodedTiles, unitAt, knockbackStep, manhattan } from './grid-and-pathing.js';

// Deterministic seeded RNG so a shared seed replays the same battle.
export function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return function nextRandom() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Price an attack: damage, hit chance and the terrain tags that explain both.
export function previewAttack(state, attacker, defender, weapon) {
  const tags = [];
  let hit = weapon.hit;
  let damage = weapon.damage;
  const defenderTerrain = terrainAt(state, defender.x, defender.y);
  if (defender.marked) { hit += 20; tags.push('MARKED +20% HIT'); }
  if (hasBulkheadCover(state, defender)) { hit -= 15; tags.push('BULKHEAD COVER -15%'); }
  if (defenderTerrain === 'mire') { hit += 10; tags.push('MIRE DRAG +10% HIT'); }
  if (defenderTerrain === 'flooded' && weapon.id === 'surge') { damage += 2; tags.push('FLOODED +2 DMG'); }
  else if (defenderTerrain === 'flooded') tags.push('IN FLOOD ⚡ SURGE-READY');
  if (defender.kind === 'crab' && defenderTerrain === 'dry' && !defender.marked) {
    hit -= 10; tags.push('CRAB DODGE -10%');
  }
  if (defender.braced) { damage = Math.max(1, damage - 3); tags.push('BRACED -3 DMG'); }
  hit = Math.max(5, Math.min(100, hit));
  return { damage, hit, tags, lethal: damage >= defender.hp + defender.shield };
}

function applyDamage(state, target, amount, events, label) {
  let remaining = amount;
  if (target.shield > 0) {
    const absorbed = Math.min(target.shield, remaining);
    target.shield -= absorbed; remaining -= absorbed;
    if (absorbed > 0) events.push({ type: 'floater', x: target.x, y: target.y, text: 'SHIELD -' + absorbed, colour: '#57e6ff' });
  }
  target.hp = Math.max(0, target.hp - remaining);
  target.flash = 1;
  events.push({ type: 'floater', x: target.x, y: target.y, text: label || ('-' + amount), colour: '#ffd75c' });
  if (target.hp <= 0) events.push({ type: 'death', unit: target });
  return amount - remaining;
}

function missReason(state, defender, weapon) {
  if (hasBulkheadCover(state, defender)) return 'MISS — BULKHEAD COVER';
  if (defender.kind === 'crab' && terrainAt(state, defender.x, defender.y) === 'dry') return 'MISS — CRAB DODGED';
  if (terrainAt(state, defender.x, defender.y) === 'mire') return 'MISS — MIRE DRAG';
  return 'MISS';
}

// Resolve one priced attack. Returns event objects the renderer animates.
export function resolveAttack(state, attacker, defender, weapon) {
  const events = [{ type: 'lunge', unit: attacker, towardX: defender.x, towardY: defender.y }];
  const price = previewAttack(state, attacker, defender, weapon);
  const roll = Math.floor(state.rng() * 100) + 1;
  if (roll > price.hit) {
    events.push({ type: 'floater', x: defender.x, y: defender.y, text: missReason(state, defender, weapon), colour: '#ff5c7a', big: true });
    events.push({ type: 'log', text: `${classOf(attacker).name} missed ${classOf(defender).name} (rolled ${roll} vs ${price.hit}%).` });
    return events;
  }
  const dealt = applyDamage(state, defender, price.damage, events);
  events.push({ type: 'log', text: `${classOf(attacker).name} hit ${classOf(defender).name} for ${price.damage}.` });
  if (weapon.id === 'leech' && dealt > 0) {
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + dealt);
    events.push({ type: 'floater', x: attacker.x, y: attacker.y, text: '+' + dealt + ' SIPHON', colour: '#9dff8a' });
  }
  if (weapon.id === 'anchor') defender.rooted = true;
  if (weapon.id === 'ping') defender.marked = true;
  if (defender.braced && defender.hp > 0 && manhattan(attacker.x, attacker.y, defender.x, defender.y) === 1) {
    applyDamage(state, attacker, 3, events, 'COUNTER -3');
  }
  return events;
}

// Reel In: drag the target up to 2 tiles toward the harpooner.
export function resolveReelIn(state, attacker, defender, weapon) {
  const events = resolveAttack(state, attacker, defender, weapon);
  if (defender.hp <= 0) return events;
  for (let step = 0; step < 2; step++) {
    const dx = Math.sign(attacker.x - defender.x);
    const dy = Math.sign(attacker.y - defender.y);
    const moveX = Math.abs(attacker.x - defender.x) >= Math.abs(attacker.y - defender.y);
    const result = knockbackStep(state, defender, moveX ? dx : 0, moveX ? 0 : dy);
    if (result !== 'moved') break;
    events.push({ type: 'floater', x: defender.x, y: defender.y, text: 'REELED!', colour: '#ffb347' });
  }
  return events;
}

// Surge Chain: every enemy standing in the target's connected flood takes it.
export function surgeChainTargets(state, firstTarget) {
  const flooded = connectedFloodedTiles(state, firstTarget.x, firstTarget.y);
  if (!flooded.size) return [firstTarget];
  return state.units.filter((u) => u.side === 'enemy' && u.hp > 0 && flooded.has(u.x + ',' + u.y));
}
export function resolveSurgeChain(state, attacker, firstTarget, weapon) {
  const events = [];
  const targets = surgeChainTargets(state, firstTarget);
  events.push({ type: 'chain', tiles: [...connectedFloodedTiles(state, firstTarget.x, firstTarget.y)] });
  for (const target of targets) events.push(...resolveAttack(state, attacker, target, weapon));
  if (targets.length > 1) {
    events.push({ type: 'floater', x: firstTarget.x, y: firstTarget.y - 1, text: 'SURGE x' + targets.length + '!', colour: '#57e6ff', big: true });
  }
  return events;
}

// Depth Charge: cross blast that shoves victims; bulkheads crush, breaches kill.
export function resolveDepthCharge(state, attacker, tx, ty, weapon) {
  const events = [{ type: 'blast', x: tx, y: ty }];
  const victims = state.units.filter((u) => u.hp > 0 && manhattan(u.x, u.y, tx, ty) <= 1 && u.id !== attacker.id);
  for (const victim of victims) {
    applyDamage(state, victim, weapon.damage, events);
    if (victim.hp <= 0) continue;
    const dx = Math.sign(victim.x - tx), dy = Math.sign(victim.y - ty);
    if (dx === 0 && dy === 0) continue;
    const result = knockbackStep(state, victim, dx, dy);
    if (result === 'crush') {
      applyDamage(state, victim, 3, events, 'CRUSH +3');
      events.push({ type: 'log', text: `${classOf(victim).name} slammed into a bulkhead: CRUSH +3.` });
    } else if (result === 'breach') {
      victim.hp = 0;
      events.push({ type: 'floater', x: victim.x, y: victim.y, text: 'INTO THE BREACH!', colour: '#ff5c7a', big: true });
      events.push({ type: 'death', unit: victim });
    } else {
      events.push({ type: 'floater', x: victim.x, y: victim.y, text: 'KNOCKED BACK', colour: '#ff8a5c' });
    }
  }
  return events;
}
export { unitAt };
