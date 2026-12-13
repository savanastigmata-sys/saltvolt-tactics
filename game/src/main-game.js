// Main game: state, input (mouse + keyboard), the player/enemy turn loop,
// ability execution, win/lose flow across three decks, and deterministic
// shot-state setups (?shot=cover|surge|enemy|secured) so every screenshot is
// a real render of a specific mid-game moment.
import { DIVER_CLASSES, classOf, makeUnit, resetUnitIds } from './unit-classes.js';
import { DECKS, deckTiles } from './decks-and-objectives.js';
import {
  computeMoveRange, pathToTile, computeThreatTiles, connectedFloodedTiles,
  manhattan, unitAt, terrainAt, TERRAIN,
} from './grid-and-pathing.js';
import {
  makeSeededRng, previewAttack, resolveAttack, resolveReelIn,
  resolveSurgeChain, surgeChainTargets, resolveDepthCharge,
} from './combat-and-preview.js';
import { planEnemyTurn, telegraphWeapon } from './enemy-ai.js';
import { drawBoard, tileFromPixel } from './render-board.js';
import { drawUnit, drawFloaters } from './render-units.js';
import { drawTopBar, drawSidePanel, drawBottomBar, drawBanner } from './hud-and-turn-order.js';
import { sfx } from './audio-synth.js';
import { loadSave, recordDeckSecured } from './save-deck.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = Number(params.get('seed') || 20261213);

const state = {
  deckIndex: 0, tiles: [], units: [], turn: 1, phase: 'player',
  selectedId: null, armedAction: null, hoverTile: null,
  floaters: [], log: [], banner: null, rng: makeSeededRng(SEED),
  undoSnapshot: null, chainTiles: null, hint: '', save: loadSave(),
};
let buttons = [];

function logLine(text) { state.log.push(text); if (state.log.length > 30) state.log.shift(); }
function selectedUnit() { return state.units.find((u) => u.id === state.selectedId && u.hp > 0) || null; }
function diversAlive() { return state.units.filter((u) => u.side === 'diver' && u.hp > 0); }
function enemiesAlive() { return state.units.filter((u) => u.side === 'enemy' && u.hp > 0); }

function startDeck(index) {
  state.deckIndex = index;
  state.tiles = deckTiles(index);
  resetUnitIds();
  state.units = [
    ...DECKS[index].divers.map(([kind, x, y]) => makeUnit('diver', kind, x, y)),
    ...DECKS[index].enemies.map(([kind, x, y]) => makeUnit('enemy', kind, x, y)),
  ];
  state.turn = 1;
  state.phase = 'player';
  state.banner = null;
  state.floaters = [];
  state.undoSnapshot = null;
  state.armedAction = null;
  state.chainTiles = null;
  state.log = [DECKS[index].name + ' — hostiles in the floodwater.'];
  state.selectedId = state.units[0].id;
  state.hint = 'Harpooner selected: click a blue tile to move, or an enemy in range to attack.';
}

function applyEvents(events) {
  for (const event of events) {
    if (event.type === 'floater') {
      state.floaters.push({ x: event.x, y: event.y, text: event.text, colour: event.colour, big: !!event.big, life: 1.6 });
      if (event.text.startsWith('MISS')) sfx.miss();
      else if (event.text.includes('CRUSH')) sfx.crush();
      else if (event.text.includes('SURGE')) sfx.surge();
      else sfx.hit();
    } else if (event.type === 'log') logLine(event.text);
    else if (event.type === 'death') logLine(classOf(event.unit).name + ' is down!');
    else if (event.type === 'chain') {
      state.chainTiles = new Set(event.tiles);
      setTimeout(() => { state.chainTiles = null; }, 900);
    } else if (event.type === 'lunge') {
      event.unit.lungeX = Math.sign(event.towardX - event.unit.x) * 12;
      event.unit.lungeY = Math.sign(event.towardY - event.unit.y) * 12;
    }
  }
  checkDeckEnd();
}

function checkDeckEnd() {
  if (state.banner) return;
  if (enemiesAlive().length === 0 || diversAlive().length === 0) state.phase = 'done';
  if (enemiesAlive().length === 0) {
    const last = state.deckIndex >= DECKS.length - 1;
    state.save = recordDeckSecured(state.deckIndex, state.turn);
    state.banner = {
      title: last ? 'SHIP SAVED!' : 'DECK SECURED',
      subtitle: DECKS[state.deckIndex].name + ' cleared in ' + state.turn + ' turns. ' +
        diversAlive().length + ' of 5 divers standing. ' +
        (last ? 'The vault is yours, Captain.' : 'The next deck is deeper, darker, and fuller of teeth.'),
      buttonLabel: last ? '▶ PLAY AGAIN (DECK 1)' : '▶ NEXT DECK ▸',
      action: last ? 'restart-campaign' : 'next-deck',
    };
    sfx.win();
  } else if (diversAlive().length === 0) {
    state.banner = {
      title: 'DECK LOST',
      subtitle: 'The flood takes another crew. Re-think the combo: flood first, reel second, surge third, crush last.',
      buttonLabel: '⟳ RETRY THIS DECK',
      action: 'retry-deck',
    };
    sfx.lose();
  }
}

function weaponFor(unit, actionId) {
  const spec = classOf(unit);
  if (actionId === 'attack') return { id: 'attack', name: 'Attack', damage: spec.damage, hit: spec.hit, minRange: spec.minRange, maxRange: spec.maxRange, target: 'enemy' };
  return spec.abilities[Number(actionId.split('-')[1])];
}
function inWeaponRange(unit, weapon, tx, ty) {
  const d = manhattan(unit.x, unit.y, tx, ty);
  return d >= weapon.minRange && d <= weapon.maxRange;
}

function finishAction(unit, actionId) {
  unit.acted = true;
  if (actionId.startsWith('ability-')) {
    const index = Number(actionId.split('-')[1]);
    unit.cooldowns[index] = classOf(unit).abilities[index].cooldown;
  }
  state.armedAction = null;
  state.undoSnapshot = null;
  const next = diversAlive().find((u) => !(u.moved && u.acted));
  if (next && unit.moved) state.selectedId = next.id;
  state.hint = diversAlive().every((u) => u.moved && u.acted)
    ? 'All divers spent — END TURN when ready.'
    : 'Next diver ready. Blue = move, red = enemy threat.';
}

function executeAction(unit, actionId, tx, ty) {
  const weapon = weaponFor(unit, actionId);
  const target = unitAt(state, tx, ty);
  if (weapon.target === 'enemy') {
    if (!target || target.side !== 'enemy' || !inWeaponRange(unit, weapon, tx, ty)) return false;
    if (weapon.id === 'reel') applyEvents(resolveReelIn(state, unit, target, weapon));
    else if (weapon.id === 'surge') applyEvents(resolveSurgeChain(state, unit, target, weapon));
    else {
      if (weapon.id === 'ping') sfx.ping();
      applyEvents(resolveAttack(state, unit, target, weapon));
    }
  } else if (weapon.target === 'ally') {
    if (!target || target.side !== 'diver' || !inWeaponRange(unit, weapon, tx, ty)) return false;
    if (weapon.id === 'weld') {
      target.shield += 6;
      applyEvents([{ type: 'floater', x: target.x, y: target.y, text: '+6 SHIELD', colour: '#57e6ff', big: true },
        { type: 'log', text: 'Arc-Welder welded cover onto ' + classOf(target).name + '.' }]);
    } else if (weapon.id === 'swap') {
      const [ux, uy] = [unit.x, unit.y];
      unit.x = target.x; unit.y = target.y; target.x = ux; target.y = uy;
      unit.moved = true;
      applyEvents([{ type: 'floater', x: unit.x, y: unit.y, text: 'SLIPSTREAM!', colour: '#9dff8a', big: true },
        { type: 'log', text: 'Sonar-Scout swapped places with ' + classOf(target).name + '.' }]);
      sfx.move();
    }
  } else if (weapon.target === 'tile') {
    if (!inWeaponRange(unit, weapon, tx, ty)) return false;
    if (weapon.id === 'charge') {
      sfx.crush();
      applyEvents(resolveDepthCharge(state, unit, tx, ty, weapon));
    } else if (weapon.id === 'flood') {
      let flooded = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const fx = tx + dx, fy = ty + dy;
        if (fx < 0 || fy < 0 || fx >= 10 || fy >= 8) continue;
        if (state.tiles[fy][fx] === 'dry' || state.tiles[fy][fx] === 'mire') { state.tiles[fy][fx] = 'flooded'; flooded++; }
      }
      sfx.flood();
      applyEvents([{ type: 'floater', x: tx, y: ty, text: 'DECK FLOODED ⚡', colour: '#57e6ff', big: true },
        { type: 'log', text: 'Siphon flooded ' + flooded + ' tiles — they conduct Surge now.' }]);
    }
  } else if (weapon.target === 'self') {
    unit.braced = true;
    unit.shield += 4;
    applyEvents([{ type: 'floater', x: unit.x, y: unit.y, text: 'BRACED +4', colour: '#57e6ff', big: true },
      { type: 'log', text: 'Dredger braced: armour up, counterattacks armed.' }]);
  }
  finishAction(unit, actionId);
  return true;
}

function armAction(actionId) {
  const unit = selectedUnit();
  if (!unit || unit.side !== 'diver' || unit.acted || state.phase !== 'player' || state.banner) return;
  const weapon = weaponFor(unit, actionId);
  if (weapon.target === 'self') { executeAction(unit, actionId, unit.x, unit.y); return; }
  state.armedAction = state.armedAction === actionId ? null : actionId;
  sfx.select();
  state.hint = state.armedAction
    ? weapon.name + ' armed: click a target in range ' + weapon.minRange + '-' + weapon.maxRange + '. Esc cancels.'
    : 'Action cancelled.';
}

function clickTile(tx, ty) {
  if (state.phase !== 'player' || state.banner) return;
  const clicked = unitAt(state, tx, ty);
  const unit = selectedUnit();
  if (state.armedAction && unit) {
    if (executeAction(unit, state.armedAction, tx, ty)) return;
    if (clicked && clicked.side === 'diver') { selectUnit(clicked); return; }
    state.hint = 'Out of range or wrong target — Esc cancels, or pick another tile.';
    return;
  }
  if (clicked && clicked.side === 'diver') { selectUnit(clicked); return; }
  if (!unit || unit.side !== 'diver') return;
  if (clicked && clicked.side === 'enemy' && !unit.acted &&
      inWeaponRange(unit, weaponFor(unit, 'attack'), tx, ty)) {
    executeAction(unit, 'attack', tx, ty);
    return;
  }
  if (!unit.moved) {
    const range = computeMoveRange(state, unit, classOf(unit).move);
    if (range.dist.has(tx + ',' + ty) && !(tx === unit.x && ty === unit.y)) {
      state.undoSnapshot = { unitId: unit.id, x: unit.x, y: unit.y };
      unit.x = tx; unit.y = ty; unit.moved = true;
      sfx.move();
      logLine(classOf(unit).name + ' moved to ' + TERRAIN[terrainAt(state, tx, ty)].label.toLowerCase() + '.');
      state.hint = unit.acted ? 'Move done.' : 'Moved. Now attack [A] or use an ability [1]/[2] — or U to undo.';
      return;
    }
  }
  state.hint = 'Blue tiles are reachable moves. Enemies in weapon range can be clicked to attack.';
}
function selectUnit(unit) {
  state.selectedId = unit.id;
  state.armedAction = null;
  sfx.select();
  state.hint = classOf(unit).name + ' selected — ' +
    (unit.moved ? 'already moved' : 'click blue to move') + ', ' +
    (unit.acted ? 'already acted.' : 'click an enemy or arm an ability.');
}

function undoMove() {
  const snap = state.undoSnapshot;
  if (!snap) return;
  const unit = state.units.find((u) => u.id === snap.unitId);
  if (unit && !unit.acted) {
    unit.x = snap.x; unit.y = snap.y; unit.moved = false;
    state.selectedId = unit.id;
    state.hint = 'Move undone.';
  }
  state.undoSnapshot = null;
}

function endPlayerTurn() {
  if (state.phase !== 'player' || state.banner) return;
  state.phase = 'enemy';
  state.armedAction = null;
  state.undoSnapshot = null;
  state.hint = 'Enemy turn — watch the telegraphs resolve…';
  const queue = enemiesAlive().slice()
    .sort((a, b) => classOf(b).initiative - classOf(a).initiative);
  let step = 0;
  const runStep = () => {
    if (state.banner) return;
    if (step === 0) {
      // Telegraphs resolve first: move off the red tile or take the blow.
      for (const enemy of enemiesAlive()) {
        if (!enemy.telegraph) continue;
        const [tx, ty] = enemy.telegraph;
        enemy.telegraph = null;
        const victim = unitAt(state, tx, ty);
        if (victim && victim.side === 'diver') {
          applyEvents(resolveAttack(state, enemy, victim, telegraphWeapon(enemy)));
          logLine(classOf(enemy).name + '\'s telegraphed slam landed!');
        } else {
          applyEvents([{ type: 'floater', x: tx, y: ty, text: 'SLAM — EMPTY DECK!', colour: '#9dff8a', big: true }]);
        }
      }
    }
    if (step >= queue.length) { startPlayerTurn(); return; }
    const enemy = queue[step++];
    if (enemy.hp > 0) {
      const plan = planEnemyTurn(state, enemy);
      enemy.x = plan.moveTo[0]; enemy.y = plan.moveTo[1];
      if (plan.telegraph) {
        enemy.telegraph = plan.telegraph;
        applyEvents([{ type: 'floater', x: enemy.x, y: enemy.y, text: '⚠ WINDING UP!', colour: '#ff8fa5', big: true },
          { type: 'log', text: classOf(enemy).name + ' telegraphs a heavy attack — move off the red tile!' }]);
      } else if (plan.target && plan.target.hp > 0) {
        applyEvents(resolveAttack(state, enemy, plan.target, classOf(enemy)));
      }
      enemy.rooted = false;
    }
    setTimeout(runStep, SHOT ? 0 : 620);
  };
  setTimeout(runStep, SHOT ? 0 : 450);
}

function startPlayerTurn() {
  if (state.banner) return;
  state.turn += 1;
  state.phase = 'player';
  for (const unit of state.units) {
    unit.moved = false; unit.acted = false; unit.braced = false; unit.marked = false;
    unit.cooldowns = unit.cooldowns.map((c) => Math.max(0, c - 1));
  }
  const first = diversAlive()[0];
  if (first) state.selectedId = first.id;
  state.hint = 'Turn ' + state.turn + ' — blue is your move range, red is enemy threat.';
  logLine('— Turn ' + state.turn + ' —');
}

function pressButton(id) {
  if (id === 'end-turn') endPlayerTurn();
  else if (id === 'undo') undoMove();
  else if (id === 'restart') { startDeck(state.deckIndex); }
  else if (id === 'banner-button' && state.banner) {
    if (state.banner.action === 'next-deck') startDeck(state.deckIndex + 1);
    else if (state.banner.action === 'restart-campaign') startDeck(0);
    else startDeck(state.deckIndex);
  } else armAction(id);
}

// --- View model: overlays + preview, recomputed each frame from state. ---
function buildView() {
  const unit = selectedUnit();
  const view = { hint: state.hint, canUndo: !!state.undoSnapshot, armedAction: state.armedAction, preview: null };
  const overlays = { threat: null, moveTiles: null, path: null, hoverTile: state.hoverTile, trajectory: null, chainTiles: state.chainTiles };
  if (state.phase === 'player' && !state.banner) {
    overlays.threat = computeThreatTiles(state, enemiesAlive(), classOf);
  }
  if (unit && unit.side === 'diver' && state.phase === 'player' && !state.banner) {
    if (!unit.moved) {
      // Move range stays visible even with a weapon armed: positioning and
      // targeting are one decision, so the board shows both at once.
      const range = computeMoveRange(state, unit, classOf(unit).move);
      overlays.moveTiles = [...range.dist.keys()]
        .map((k) => k.split(',').map(Number))
        .filter(([x, y]) => !(x === unit.x && y === unit.y));
      if (state.hoverTile) overlays.path = pathToTile(range, unit, state.hoverTile[0], state.hoverTile[1]);
    }
    const actionId = state.armedAction || (!unit.acted ? 'attack' : null);
    if (actionId && state.hoverTile) {
      const weapon = weaponFor(unit, actionId);
      const [hx, hy] = state.hoverTile;
      const target = unitAt(state, hx, hy);
      if (weapon.target === 'enemy' && target && target.side === 'enemy' && inWeaponRange(unit, weapon, hx, hy)) {
        const price = previewAttack(state, unit, target, weapon);
        const tags = [...price.tags];
        if (weapon.id === 'surge') {
          const chain = surgeChainTargets(state, target);
          tags.unshift('CHAIN x' + chain.length + ' IN FLOOD');
          overlays.chainTiles = connectedFloodedTiles(state, target.x, target.y);
        }
        view.preview = {
          title: classOf(unit).name + ' → ' + classOf(target).name + '  (' + (weapon.name || 'Attack') + ')',
          damage: price.damage, hit: price.hit, tags, lethal: price.lethal,
        };
        overlays.trajectory = [unit.x, unit.y, hx, hy];
      } else if (weapon.target === 'tile' && inWeaponRange(unit, weapon, hx, hy)) {
        view.preview = {
          title: classOf(unit).name + ' → ' + TERRAIN[terrainAt(state, hx, hy)].label + '  (' + weapon.name + ')',
          damage: weapon.damage, hit: weapon.hit,
          tags: [weapon.note.toUpperCase()], lethal: false,
        };
        overlays.trajectory = [unit.x, unit.y, hx, hy];
      }
    }
  }
  return { view, overlays };
}

function render(time) {
  ctx.fillStyle = '#0b0f22';
  ctx.fillRect(0, 0, 1280, 800);
  const { view, overlays } = buildView();
  drawTopBar(ctx, state);
  drawBoard(ctx, state, overlays, time);
  const sorted = state.units.slice().sort((a, b) => a.y - b.y);
  for (const unit of sorted) drawUnit(ctx, unit, state, time);
  drawFloaters(ctx, state.floaters);
  buttons = [
    ...drawSidePanel(ctx, state, view),
    ...drawBottomBar(ctx, state, view),
    ...drawBanner(ctx, state),
  ];
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!SHOT) {
    for (const floater of state.floaters) floater.life -= dt * 0.55;
    state.floaters = state.floaters.filter((f) => f.life > 0);
    for (const unit of state.units) {
      unit.flash = Math.max(0, unit.flash - dt * 2.4);
      unit.lungeX *= 0.82; unit.lungeY *= 0.82;
    }
    render(now);
  } else {
    render(1200); // frozen clock: screenshots are exact, repeatable renders
  }
  requestAnimationFrame(frame);
}

// --- Input ---
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return [(event.clientX - rect.left) * 1280 / rect.width, (event.clientY - rect.top) * 800 / rect.height];
}
canvas.addEventListener('mousemove', (event) => {
  const [px, py] = canvasPoint(event);
  state.hoverTile = tileFromPixel(px, py);
});
canvas.addEventListener('click', (event) => {
  const [px, py] = canvasPoint(event);
  const button = buttons.find((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
  if (button) { pressButton(button.id); return; }
  const tile = tileFromPixel(px, py);
  if (tile) clickTile(tile[0], tile[1]);
});
window.addEventListener('keydown', (event) => {
  if (event.key === 'Tab') {
    event.preventDefault();
    const divers = diversAlive();
    const index = divers.findIndex((u) => u.id === state.selectedId);
    selectUnit(divers[(index + 1) % divers.length]);
  } else if (event.key === ' ') { event.preventDefault(); endPlayerTurn(); }
  else if (event.key === 'Escape') { state.armedAction = null; }
  else if (event.key === 'u' || event.key === 'U') undoMove();
  else if (event.key === 'r' || event.key === 'R') startDeck(state.deckIndex);
  else if (event.key === 'a' || event.key === 'A') armAction('attack');
  else if (event.key === '1') armAction('ability-0');
  else if (event.key === '2') armAction('ability-1');
  else if (event.key.startsWith('Arrow')) {
    event.preventDefault();
    const [hx, hy] = state.hoverTile || [0, 0];
    const dx = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    const dy = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    state.hoverTile = [Math.max(0, Math.min(9, hx + dx)), Math.max(0, Math.min(7, hy + dy))];
  } else if (event.key === 'Enter' && state.hoverTile) {
    clickTile(state.hoverTile[0], state.hoverTile[1]);
  }
});

// --- Deterministic shot states: real mid-game moments, frozen for capture. ---
function place(kind, x, y, hp) {
  const unit = state.units.find((u) => u.kind === kind && u.hp > 0 && !u.placed);
  unit.x = x; unit.y = y; unit.placed = true;
  if (hp) unit.hp = hp;
  return unit;
}
function setupShotState() {
  startDeck(0);
  state.units.forEach((u) => { u.placed = false; });
  if (SHOT === 'cover') {
    state.turn = 3;
    const harpooner = place('harpooner', 1, 3, 19);
    place('welder', 1, 5, 18); place('dredger', 2, 5, 24);
    place('scout', 0, 2, 16); place('siphon', 0, 6, 15);
    const spitter = place('spitter', 4, 2, 9);
    place('crab', 7, 2, 14); place('crab', 6, 6, 11);
    place('spitter', 8, 4, 12); place('crab', 8, 7, 14);
    state.selectedId = harpooner.id;
    state.armedAction = 'attack';
    state.hoverTile = [spitter.x, spitter.y];
    state.log = ['Siphon flooded the ballroom floor.', 'Harpooner lines up the Silt-Spitter in the flood…'];
    state.hint = 'Harpooner → Silt-Spitter: preview prices the shot before you commit.';
  } else if (SHOT === 'surge') {
    state.turn = 4;
    place('harpooner', 0, 3, 17);
    const welder = place('welder', 2, 4, 14);
    place('dredger', 3, 5, 22); place('scout', 1, 6, 12); place('siphon', 0, 5, 18);
    place('crab', 3, 1, 10);
    const spitter = place('spitter', 4, 2, 8);
    place('crab', 2, 3, 13);
    place('spitter', 8, 4, 12); place('crab', 8, 7, 14);
    state.selectedId = welder.id;
    state.armedAction = 'ability-0';
    state.hoverTile = [spitter.x, spitter.y];
    state.floaters = [{ x: 6, y: 1, text: 'SURGE READY ⚡', colour: '#57e6ff', big: true, life: 1.6 }];
    state.log = ['Three hostiles standing in one connected flood.', 'Arc-Welder arms Surge Chain — the puddle is the weapon.'];
    state.hint = 'Surge Chain armed: one shot, every enemy in the connected flood.';
  } else if (SHOT === 'enemy') {
    state.turn = 4;
    state.phase = 'enemy';
    place('harpooner', 2, 3, 13); place('welder', 1, 5, 11);
    const dredger = place('dredger', 4, 4, 20);
    place('scout', 0, 2, 9); place('siphon', 1, 6, 14);
    place('crab', 6, 3, 7);
    const spitter = place('spitter', 8, 4, 12);
    place('crab', 7, 6, 14); place('spitter', 9, 1, 10); place('crab', 8, 7, 5);
    spitter.telegraph = [dredger.x, dredger.y];
    state.selectedId = dredger.id;
    state.floaters = [
      { x: 5, y: 1, text: 'MISS — BULKHEAD COVER', colour: '#ff5c7a', big: true, life: 1.6 },
      { x: 6, y: 5, text: 'CRUSH +3', colour: '#ffd75c', big: true, life: 1.4 },
      { x: 2, y: 2, text: '-5', colour: '#ffd75c', big: false, life: 1.2 },
    ];
    state.log = ['Skitter-Crab missed the Dredger: bulkhead cover.', 'Depth Charge slammed a crab into the bulkhead: CRUSH +3.', 'Silt-Spitter telegraphs a heavy glob on the Dredger!'];
    state.hint = 'Enemy turn: misses name their reason; red telegraphs warn you.';
  } else if (SHOT === 'secured') {
    state.turn = 5;
    place('harpooner', 1, 3, 15); place('welder', 1, 5, 12);
    place('dredger', 8, 4, 19); place('scout', 8, 2, 10); place('siphon', 1, 6, 14);
    for (const enemy of enemiesAlive()) enemy.hp = 0;
    state.log = ['Last hostile down — the ballroom drains quiet.', 'Deck 1 secured in 5 turns.'];
    state.hint = 'Deck secured. The next deck is waiting.';
    checkDeckEnd();
  }
}

if (SHOT) {
  document.body.classList.add('shot');
  setupShotState();
} else {
  startDeck(0);
}
requestAnimationFrame(frame);

// Small handle for automated smoke tests; harmless in normal play.
window.__saltvolt = { state, clickTile, armAction, endPlayerTurn, pressButton, startDeck };
