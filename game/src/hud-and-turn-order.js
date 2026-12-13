// HUD and turn order: title, initiative ribbon with portraits and HP, the
// objective and turn counter, the selected-diver card, the damage preview
// card with terrain tags, ability buttons, combat log and end banners.
import { classOf } from './unit-classes.js';
import { DECKS } from './decks-and-objectives.js';

export const PANEL = { x: 800, y: 116, w: 456, h: 608 };

function panelBox(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16,20,42,0.94)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.65)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.stroke();
}
function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', cursorY = y;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, cursorY);
      line = word; cursorY += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, cursorY);
  return cursorY + lineHeight;
}

export function turnOrderOf(state) {
  return state.units
    .filter((u) => u.hp > 0)
    .slice()
    .sort((a, b) => (classOf(b).initiative - classOf(a).initiative) || (a.id - b.id));
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = '#10142a';
  ctx.fillRect(0, 0, 1280, 104);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 34px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('SALTVOLT', 24, 44);
  ctx.fillStyle = '#aef3ff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('TURN-BASED TACTICS', 26, 68);
  ctx.fillStyle = '#8f97c4';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('brass divers vs the abyss', 26, 88);

  // Initiative ribbon: portrait, class tag, HP bar, done-state dimming.
  const order = turnOrderOf(state);
  const startX = 216, slotW = Math.min(64, 760 / Math.max(1, order.length));
  ctx.fillStyle = '#ffd75c';
  ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('TURN ORDER ▸', startX, 24);
  order.forEach((unit, i) => {
    const spec = classOf(unit);
    const cx = startX + i * slotW + slotW / 2;
    const done = unit.side === 'diver' ? (unit.moved && unit.acted) : state.phase === 'player';
    ctx.globalAlpha = done && state.phase === 'player' && unit.side === 'diver' ? 0.45 : 1;
    ctx.fillStyle = unit.side === 'diver' ? '#2a3358' : '#4a2432';
    ctx.beginPath(); ctx.arc(cx, 56, 21, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = state.selectedId === unit.id ? '#ffffff' : spec.colour;
    ctx.lineWidth = state.selectedId === unit.id ? 4 : 2.5;
    ctx.beginPath(); ctx.arc(cx, 56, 21, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = spec.colour;
    ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(spec.short, cx, 61);
    ctx.fillStyle = '#2a2f4a';
    ctx.fillRect(cx - 20, 82, 40, 6);
    ctx.fillStyle = unit.hp / unit.maxHp > 0.4 ? '#7dff6a' : '#ff5c5c';
    ctx.fillRect(cx - 20, 82, 40 * (unit.hp / unit.maxHp), 6);
    ctx.fillStyle = '#dfe6ff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(unit.hp + '', cx, 100);
    ctx.globalAlpha = 1;
  });

  panelBox(ctx, 1004, 12, 252, 80);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.phase === 'player' ? '#7dff6a' : '#ff8fa5';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(state.banner ? 'DECK DONE' : (state.phase === 'player' ? 'YOUR TURN' : 'ENEMY TURN'), 1130, 44);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('TURN ' + state.turn + '  ·  ' + DECKS[state.deckIndex].name.split('—')[0].trim(), 1130, 74);
}

export function drawSidePanel(ctx, state, view) {
  const { x, y, w } = PANEL;
  const buttons = [];
  panelBox(ctx, x, y, w, PANEL.h);
  let cy = y + 34;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd75c';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(DECKS[state.deckIndex].name, x + 18, cy); cy += 26;
  ctx.fillStyle = '#dfe6ff';
  ctx.font = '17px system-ui, sans-serif';
  cy = wrapText(ctx, 'OBJECTIVE: ' + DECKS[state.deckIndex].objective, x + 18, cy, w - 36, 22);
  const hostilesLeft = state.units.filter((u) => u.side === 'enemy' && u.hp > 0).length;
  ctx.fillStyle = '#ff8fa5';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('HOSTILES LEFT: ' + hostilesLeft, x + 18, cy + 2); cy += 34;

  const selected = state.units.find((u) => u.id === state.selectedId && u.hp > 0);
  if (selected) {
    const spec = classOf(selected);
    ctx.fillStyle = spec.colour;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(spec.name.toUpperCase(), x + 18, cy); cy += 26;
    ctx.fillStyle = '#dfe6ff';
    ctx.font = '17px system-ui, sans-serif';
    const moveState = selected.moved ? 'moved ✓' : 'MOVE ' + spec.move;
    const actState = selected.acted ? 'acted ✓' : 'DMG ' + spec.damage + ' · RNG ' + spec.minRange + '-' + spec.maxRange + ' · HIT ' + spec.hit + '%';
    ctx.fillText('HP ' + selected.hp + '/' + selected.maxHp + (selected.shield ? ' +' + selected.shield + ' shield' : '') + '   ' + moveState + '   ' + actState, x + 18, cy); cy += 24;
    ctx.fillStyle = '#8f97c4';
    ctx.font = 'italic 15px system-ui, sans-serif';
    cy = wrapText(ctx, spec.blurb, x + 18, cy, w - 36, 20) + 4;
  } else {
    ctx.fillStyle = '#dfe6ff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Select a diver (click or Tab)', x + 18, cy); cy += 34;
  }

  // Damage preview card: the heart of "feel" — price before you commit.
  if (view.preview) {
    const p = view.preview;
    ctx.fillStyle = 'rgba(74,24,36,0.95)';
    ctx.beginPath(); ctx.roundRect(x + 14, cy, w - 28, 118, 10); ctx.fill();
    ctx.strokeStyle = '#ff5c7a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(x + 14, cy, w - 28, 118, 10); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    while (ctx.measureText(p.title).width > w - 150 && ctx.font !== 'bold 15px system-ui, sans-serif') {
      const size = parseInt(ctx.font.match(/(\d+)px/)[1], 10) - 1;
      ctx.font = 'bold ' + size + 'px system-ui, sans-serif';
    }
    ctx.fillText(p.title, x + 30, cy + 30);
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillStyle = '#ffd75c';
    ctx.fillText('DMG ' + p.damage, x + 30, cy + 72);
    ctx.fillStyle = p.hit >= 75 ? '#7dff6a' : '#ff8fa5';
    ctx.fillText('HIT ' + p.hit + '%', x + 220, cy + 72);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#aef3ff';
    ctx.fillText(p.tags.length ? p.tags.join('   ·   ') : 'CLEAR SHOT — no modifiers', x + 30, cy + 100);
    if (p.lethal) {
      ctx.fillStyle = '#ff5c5c';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.fillText('☠ LETHAL', x + w - 118, cy + 30);
    }
    cy += 132;
  } else {
    ctx.fillStyle = 'rgba(24,32,64,0.9)';
    ctx.beginPath(); ctx.roundRect(x + 14, cy, w - 28, 86, 10); ctx.fill();
    ctx.fillStyle = '#aef3ff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText('COMBO: Siphon FLOODS → Harpooner REELS in', x + 30, cy + 30);
    ctx.fillText('→ Arc-Welder SURGES the puddle → Dredger', x + 30, cy + 54);
    ctx.fillText('knocks survivors into BULKHEAD (+3 CRUSH).', x + 30, cy + 78);
    cy += 100;
  }

  // Ability buttons with hotkeys and cooldowns.
  if (selected && selected.side === 'diver') {
    const spec = classOf(selected);
    const actions = [
      { id: 'attack', label: '⚔ Attack', hotkey: 'A', note: 'DMG ' + spec.damage + ' · RNG ' + spec.minRange + '-' + spec.maxRange, disabled: selected.acted || state.phase !== 'player' || !!state.banner },
      ...spec.abilities.map((ability, i) => ({
        id: 'ability-' + i,
        label: ability.name,
        hotkey: ability.hotkey,
        note: selected.cooldowns[i] > 0 ? 'Cooldown ' + selected.cooldowns[i] + ' turn(s)' : ability.note,
        disabled: selected.acted || selected.cooldowns[i] > 0 || state.phase !== 'player' || !!state.banner,
      })),
    ];
    for (const action of actions) {
      const bh = 52;
      const active = view.armedAction === action.id;
      ctx.fillStyle = action.disabled ? 'rgba(40,44,70,0.9)' : (active ? '#8a6428' : 'rgba(42,51,88,0.95)');
      ctx.beginPath(); ctx.roundRect(x + 14, cy, w - 28, bh, 9); ctx.fill();
      ctx.strokeStyle = active ? '#ffd75c' : 'rgba(255,179,71,0.5)';
      ctx.lineWidth = active ? 3 : 1.5;
      ctx.beginPath(); ctx.roundRect(x + 14, cy, w - 28, bh, 9); ctx.stroke();
      ctx.fillStyle = action.disabled ? '#6a7194' : '#ffffff';
      ctx.font = 'bold 19px system-ui, sans-serif';
      ctx.fillText('[' + action.hotkey + '] ' + action.label, x + 30, cy + 24);
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillStyle = action.disabled ? '#565d80' : '#b9c2e8';
      ctx.fillText(action.note, x + 30, cy + 44);
      if (!action.disabled) buttons.push({ id: action.id, x: x + 14, y: cy, w: w - 28, h: bh });
      cy += bh + 8;
    }
  }

  // Combat log, newest last.
  cy += 2;
  ctx.fillStyle = '#ffd75c';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('COMBAT LOG', x + 18, cy); cy += 20;
  ctx.font = '14.5px system-ui, sans-serif';
  for (const line of state.log.slice(-3)) {
    ctx.fillStyle = '#b9c2e8';
    cy = wrapText(ctx, '· ' + line, x + 18, cy, w - 36, 18);
  }
  return buttons;
}

export function drawBottomBar(ctx, state, view) {
  const buttons = [];
  ctx.fillStyle = '#10142a';
  ctx.fillRect(0, 732, 1280, 68);
  ctx.fillStyle = '#dfe6ff';
  ctx.font = '16px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(view.hint, 24, 762);
  ctx.fillStyle = '#8f97c4';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Click diver → blue = move · red = enemy threat · Tab next diver · U undo move · R restart deck', 24, 786);
  const defs = [
    { id: 'undo', label: '↩ UNDO MOVE [U]', disabled: !view.canUndo },
    { id: 'restart', label: '⟳ RESTART [R]', disabled: false },
    { id: 'end-turn', label: 'END TURN ▸ [Space]', disabled: state.phase !== 'player' || !!state.banner },
  ];
  let bx = 1280 - 24;
  for (const def of defs.slice().reverse()) {
    const bw = def.id === 'end-turn' ? 232 : 176;
    bx -= bw;
    ctx.fillStyle = def.disabled ? 'rgba(40,44,70,0.9)' : (def.id === 'end-turn' ? '#1d6a3a' : 'rgba(42,51,88,0.95)');
    ctx.beginPath(); ctx.roundRect(bx, 742, bw, 48, 9); ctx.fill();
    ctx.strokeStyle = def.disabled ? '#3a4066' : '#7dff6a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(bx, 742, bw, 48, 9); ctx.stroke();
    ctx.fillStyle = def.disabled ? '#6a7194' : '#ffffff';
    ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(def.label, bx + bw / 2, 772);
    if (!def.disabled) buttons.push({ id: def.id, x: bx, y: 742, w: bw, h: 48 });
    bx -= 12;
  }
  return buttons;
}

export function drawBanner(ctx, state) {
  if (!state.banner) return [];
  const { title, subtitle, buttonLabel } = state.banner;
  ctx.fillStyle = 'rgba(5,8,20,0.42)';
  ctx.fillRect(0, 104, 1280, 628);
  panelBox(ctx, 290, 268, 700, 264);
  ctx.textAlign = 'center';
  ctx.fillStyle = title.includes('SECURED') || title.includes('SAVED') ? '#7dff6a' : '#ff5c7a';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText(title, 640, 356);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  wrapText(ctx, subtitle, 640, 398, 620, 26);
  const bx = 640 - 170, by = 448, bw = 340, bh = 56;
  ctx.fillStyle = '#1d6a3a';
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 10); ctx.fill();
  ctx.strokeStyle = '#7dff6a'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 10); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(buttonLabel, 640, by + 37);
  return [{ id: 'banner-button', x: bx, y: by, w: bw, h: bh }];
}
