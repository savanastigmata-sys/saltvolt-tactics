// Render units: five diver silhouettes you can tell apart at a glance —
// spear-crest, dual-coil, diving bell, dish helm, glass tank — and three
// abyssal shapes, each with HP bar, status pips and a name plate.
import { classOf } from './unit-classes.js';
import { tileCentre } from './render-board.js';

function brassBody(ctx, cx, cy, colour) {
  ctx.fillStyle = '#8a6428';
  ctx.beginPath(); ctx.ellipse(cx, cy + 12, 17, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.ellipse(cx, cy + 10, 13, 16, 0, 0, Math.PI * 2); ctx.fill();
  // Round brass helmet with a glowing porthole.
  ctx.fillStyle = '#c9973f';
  ctx.beginPath(); ctx.arc(cx, cy - 14, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0d2a3a';
  ctx.beginPath(); ctx.arc(cx, cy - 14, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#aef3ff';
  ctx.beginPath(); ctx.arc(cx - 3, cy - 17, 3.5, 0, Math.PI * 2); ctx.fill();
  // Boots.
  ctx.fillStyle = '#5c431a';
  ctx.fillRect(cx - 15, cy + 28, 11, 7);
  ctx.fillRect(cx + 4, cy + 28, 11, 7);
}

function drawDiverSilhouette(ctx, unit, cx, cy, time) {
  const spec = classOf(unit);
  const bob = Math.sin(time / 600 + unit.id * 1.7) * 1.5;
  cy += bob;
  if (spec.silhouette === 'spear-crest') {
    // Tall harpoon held upright, crest fin on the helmet.
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + 18, cy + 32); ctx.lineTo(cx + 28, cy - 40); ctx.stroke();
    ctx.fillStyle = '#ffd75c';
    ctx.beginPath();
    ctx.moveTo(cx + 30, cy - 56); ctx.lineTo(cx + 20, cy - 36); ctx.lineTo(cx + 38, cy - 38);
    ctx.closePath(); ctx.fill();
    brassBody(ctx, cx, cy, spec.colour);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy - 26); ctx.lineTo(cx + 4, cy - 40); ctx.lineTo(cx + 8, cy - 25);
    ctx.closePath(); ctx.fill();
  } else if (spec.silhouette === 'dual-coil') {
    // Two crackling tesla coils on the shoulders.
    brassBody(ctx, cx, cy, spec.colour);
    for (const side of [-1, 1]) {
      const coilX = cx + side * 23;
      ctx.strokeStyle = '#8a6428'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(coilX, cy + 16); ctx.lineTo(coilX, cy - 30); ctx.stroke();
      ctx.strokeStyle = '#57e6ff'; ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.ellipse(coilX, cy + 8 - i * 10, 8, 4, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#dff8ff';
      ctx.beginPath(); ctx.arc(coilX, cy - 36, 5.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(87,230,255,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy - 34); ctx.lineTo(cx - 8, cy - 44); ctx.lineTo(cx + 6, cy - 36); ctx.lineTo(cx + 22, cy - 34);
    ctx.stroke();
  } else if (spec.silhouette === 'diving-bell') {
    // Huge bell torso, tiny helmet, anchor fists.
    ctx.fillStyle = '#8a6428';
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy + 32); ctx.lineTo(cx - 20, cy - 18);
    ctx.quadraticCurveTo(cx, cy - 34, cx + 20, cy - 18);
    ctx.lineTo(cx + 26, cy + 32); ctx.closePath(); ctx.fill();
    ctx.fillStyle = spec.colour;
    ctx.beginPath();
    ctx.moveTo(cx - 19, cy + 28); ctx.lineTo(cx - 14, cy - 12);
    ctx.quadraticCurveTo(cx, cy - 24, cx + 14, cy - 12);
    ctx.lineTo(cx + 19, cy + 28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0d2a3a';
    ctx.beginPath(); ctx.arc(cx, cy - 8, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#aef3ff';
    ctx.beginPath(); ctx.arc(cx - 2.5, cy - 11, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5c431a';
    ctx.beginPath(); ctx.arc(cx - 28, cy + 22, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 28, cy + 22, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a1e0c';
    ctx.fillRect(cx - 20, cy + 30, 13, 6); ctx.fillRect(cx + 7, cy + 30, 13, 6);
  } else if (spec.silhouette === 'dish-helm') {
    // Wide sonar dish for a helmet, slim body, ping rings.
    ctx.strokeStyle = 'rgba(157,255,138,0.55)'; ctx.lineWidth = 2;
    for (const r of [26, 34]) {
      ctx.beginPath(); ctx.arc(cx, cy - 20, r, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    }
    brassBody(ctx, cx, cy, spec.colour);
    // Big upward sonar dish: a wide green bowl no other class wears.
    ctx.fillStyle = '#9dff8a';
    ctx.beginPath(); ctx.ellipse(cx, cy - 27, 31, 13, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#d8ffc8';
    ctx.beginPath(); ctx.ellipse(cx, cy - 27, 31, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4a7a3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy - 32); ctx.lineTo(cx, cy - 46); ctx.stroke();
    ctx.fillStyle = '#dfffd8';
    ctx.beginPath(); ctx.arc(cx, cy - 46, 4, 0, Math.PI * 2); ctx.fill();
  } else if (spec.silhouette === 'glass-tank') {
    // Tall glass tank of violet brine on the back, hose to the helmet.
    ctx.fillStyle = 'rgba(199,146,255,0.35)';
    ctx.strokeStyle = '#c792ff'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(cx - 26, cy - 34, 17, 58, 8);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(199,146,255,0.8)';
    ctx.fillRect(cx - 23, cy - 8, 11, 29);
    ctx.fillStyle = '#efe2ff';
    for (const [bx, by] of [[-20, 4], [-16, -14], [-21, -24]]) {
      ctx.beginPath(); ctx.arc(cx + bx, cy + by, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    brassBody(ctx, cx + 6, cy, spec.colour);
    ctx.strokeStyle = '#c792ff'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy - 30);
    ctx.quadraticCurveTo(cx + 2, cy - 42, cx + 6, cy - 26);
    ctx.stroke();
  }
}

function drawEnemySilhouette(ctx, unit, cx, cy, time) {
  const spec = classOf(unit);
  const sway = Math.sin(time / 450 + unit.id * 2.3) * 2;
  if (spec.silhouette === 'crab') {
    ctx.strokeStyle = '#a82a44'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + side * 16, cy + 8 + i * 7);
      ctx.lineTo(cx + side * 32, cy + 16 + i * 8 + sway);
      ctx.stroke();
    }
    ctx.fillStyle = '#c93a55';
    ctx.beginPath(); ctx.ellipse(cx, cy + 6, 24, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff5c7a';
    ctx.beginPath(); ctx.ellipse(cx, cy + 2, 18, 12, 0, 0, Math.PI * 2); ctx.fill();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#ff8fa5';
      ctx.beginPath(); ctx.arc(cx + side * 27, cy - 12 + sway, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7a1a30';
      ctx.beginPath();
      ctx.moveTo(cx + side * 27, cy - 12 + sway);
      ctx.lineTo(cx + side * 38, cy - 20 + sway);
      ctx.lineTo(cx + side * 34, cy - 6 + sway);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath(); ctx.arc(cx - 7, cy - 8, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 7, cy - 8, 3.5, 0, Math.PI * 2); ctx.fill();
  } else if (spec.silhouette === 'spitter') {
    ctx.strokeStyle = '#5c8a2a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy + 30);
    ctx.quadraticCurveTo(cx - 18 + sway, cy + 8, cx - 4, cy - 16);
    ctx.stroke();
    ctx.fillStyle = '#7ab83a';
    ctx.beginPath(); ctx.ellipse(cx, cy + 22, 18, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b6ff5c';
    ctx.beginPath(); ctx.arc(cx - 4, cy - 22, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a5c14';
    ctx.beginPath(); ctx.ellipse(cx - 16, cy - 20, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#eaffb0';
    ctx.beginPath(); ctx.arc(cx - 2, cy - 30, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a440c';
    ctx.beginPath(); ctx.arc(cx - 2, cy - 30, 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(182,255,92,0.8)';
    ctx.beginPath(); ctx.arc(cx - 24, cy - 14 + sway, 4, 0, Math.PI * 2); ctx.fill();
  } else if (spec.silhouette === 'golem') {
    ctx.fillStyle = '#6a5a3a';
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy + 34); ctx.lineTo(cx - 24, cy - 22);
    ctx.lineTo(cx - 8, cy - 36); ctx.lineTo(cx + 16, cy - 34);
    ctx.lineTo(cx + 28, cy - 14); ctx.lineTo(cx + 26, cy + 34);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a7648';
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy + 30); ctx.lineTo(cx - 16, cy - 16);
    ctx.lineTo(cx + 12, cy - 26); ctx.lineTo(cx + 20, cy - 8);
    ctx.lineTo(cx + 18, cy + 30); ctx.closePath(); ctx.fill();
    // Barnacle clusters and one burning eye.
    ctx.fillStyle = '#e8ddc8';
    for (const [bx, by, r] of [[-14, -20, 6], [14, -4, 7], [-6, 16, 5], [16, 20, 5], [-18, 4, 4]]) {
      ctx.beginPath(); ctx.arc(cx + bx, cy + by, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8a7648';
      ctx.beginPath(); ctx.arc(cx + bx, cy + by, r * 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8ddc8';
    }
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(cx + 2, cy - 18, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5c431a';
    ctx.beginPath(); ctx.arc(cx - 32, cy + 18, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 32, cy + 18, 10, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawUnit(ctx, unit, state, time) {
  if (unit.hp <= 0) return;
  const [baseX, baseY] = tileCentre(unit.x, unit.y);
  const cx = baseX + (unit.lungeX || 0);
  const cy = baseY + (unit.lungeY || 0);
  const spec = classOf(unit);
  const selected = state.selectedId === unit.id;
  const exhausted = unit.side === 'diver' && state.phase === 'player' && unit.moved && unit.acted;
  // Ground ring: amber for divers, red for hostiles, white pulse when selected.
  ctx.strokeStyle = selected ? '#ffffff' : (unit.side === 'diver' ? '#ffb347' : '#ff5c7a');
  ctx.lineWidth = selected ? 5 : 3;
  ctx.beginPath(); ctx.ellipse(baseX, baseY + 30, 30, 10, 0, 0, Math.PI * 2); ctx.stroke();
  if (exhausted) ctx.globalAlpha = 0.45;
  if (unit.side === 'diver') drawDiverSilhouette(ctx, unit, cx, cy, time);
  else drawEnemySilhouette(ctx, unit, cx, cy, time);
  ctx.globalAlpha = 1;
  if (unit.flash > 0) {
    ctx.fillStyle = 'rgba(255,255,255,' + (unit.flash * 0.55) + ')';
    ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.fill();
  }
  if (unit.shield > 0) {
    ctx.strokeStyle = 'rgba(87,230,255,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy - 2, 38, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  }
  // Name plate + HP bar, readable at cover scale.
  const plateW = 72;
  ctx.fillStyle = 'rgba(8,10,24,0.82)';
  ctx.beginPath(); ctx.roundRect(baseX - plateW / 2, baseY - 62, plateW, 30, 6); ctx.fill();
  ctx.fillStyle = spec.colour;
  ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(spec.short + ' ' + unit.hp + '/' + unit.maxHp, baseX, baseY - 48);
  ctx.fillStyle = '#2a2f4a';
  ctx.fillRect(baseX - 32, baseY - 43, 64, 7);
  const hpFrac = unit.hp / unit.maxHp;
  ctx.fillStyle = hpFrac > 0.5 ? '#7dff6a' : (hpFrac > 0.25 ? '#ffd75c' : '#ff5c5c');
  ctx.fillRect(baseX - 32, baseY - 43, 64 * hpFrac, 7);
  if (unit.shield > 0) {
    ctx.fillStyle = '#57e6ff';
    ctx.fillRect(baseX - 32, baseY - 43, Math.min(64, unit.shield * 6), 3);
  }
  const pips = [];
  if (unit.marked) pips.push(['MARKED', '#9dff8a']);
  if (unit.rooted) pips.push(['ROOTED', '#ffd75c']);
  if (unit.braced) pips.push(['BRACED', '#57e6ff']);
  pips.forEach(([label, colour], i) => {
    ctx.fillStyle = colour;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(label, baseX, baseY + 52 + i * 14);
  });
}

export function drawFloaters(ctx, floaters) {
  for (const floater of floaters) {
    const [cx, cy] = tileCentre(floater.x, floater.y);
    ctx.globalAlpha = Math.min(1, floater.life);
    ctx.font = 'bold ' + (floater.big ? 30 : 23) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(5,6,16,0.9)';
    const y = cy - 66 - (1 - floater.life) * 26;
    ctx.strokeText(floater.text, cx, y);
    ctx.fillStyle = floater.colour;
    ctx.fillText(floater.text, cx, y);
    ctx.globalAlpha = 1;
  }
}
