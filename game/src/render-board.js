// Render board: the flooded Art Deco deck itself — indigo hull plates, brass
// trim, conducting floodwater, bulkheads, silt mire and hull breaches — plus
// the translucent move / threat / target overlays that never hide the board.
import { COLS, ROWS } from './grid-and-pathing.js';

export const BOARD = { x: 24, y: 116, tile: 76 };
export function tileCentre(x, y) {
  return [BOARD.x + x * BOARD.tile + BOARD.tile / 2, BOARD.y + y * BOARD.tile + BOARD.tile / 2];
}
export function tileFromPixel(px, py) {
  const x = Math.floor((px - BOARD.x) / BOARD.tile);
  const y = Math.floor((py - BOARD.y) / BOARD.tile);
  return (x >= 0 && y >= 0 && x < COLS && y < ROWS) ? [x, y] : null;
}

function drawDryPlate(ctx, px, py, t, x, y) {
  ctx.fillStyle = (x + y) % 2 ? '#232a4a' : '#1d2340';
  ctx.fillRect(px, py, t, t);
  ctx.strokeStyle = 'rgba(255,179,71,0.16)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 5.5, py + 5.5, t - 11, t - 11);
  ctx.fillStyle = 'rgba(255,179,71,0.35)';
  for (const [rx, ry] of [[9, 9], [t - 9, 9], [9, t - 9], [t - 9, t - 9]]) {
    ctx.beginPath(); ctx.arc(px + rx, py + ry, 2, 0, Math.PI * 2); ctx.fill();
  }
}
function drawFloodedTile(ctx, px, py, t, time, x, y) {
  ctx.fillStyle = '#0d3a52';
  ctx.fillRect(px, py, t, t);
  ctx.fillStyle = 'rgba(87,230,255,0.20)';
  ctx.fillRect(px + 2, py + 2, t - 4, t - 4);
  ctx.strokeStyle = 'rgba(87,230,255,0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const waveY = py + 18 + i * 20 + Math.sin(time / 500 + x + y + i) * 3;
    ctx.beginPath();
    ctx.moveTo(px + 8, waveY);
    ctx.quadraticCurveTo(px + t / 2, waveY - 7, px + t - 8, waveY);
    ctx.stroke();
  }
  ctx.fillStyle = '#aef3ff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚡ FLOOD', px + t / 2, py + t - 7);
}
function drawBulkhead(ctx, px, py, t) {
  ctx.fillStyle = '#3a2c18';
  ctx.fillRect(px, py, t, t);
  ctx.fillStyle = '#8a6428';
  ctx.fillRect(px + 6, py + 6, t - 12, t - 12);
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(px + 12, py + 12, t - 24, t - 24);
  ctx.strokeStyle = '#5c431a'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px + 12, py + 12); ctx.lineTo(px + t - 12, py + t - 12);
  ctx.moveTo(px + t - 12, py + 12); ctx.lineTo(px + 12, py + t - 12);
  ctx.stroke();
  ctx.fillStyle = '#2a1e0c';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BULKHEAD', px + t / 2, py + t / 2 + 5);
}
function drawMire(ctx, px, py, t) {
  ctx.fillStyle = '#2e2a18';
  ctx.fillRect(px, py, t, t);
  ctx.fillStyle = 'rgba(150,140,70,0.5)';
  for (const [bx, by, r] of [[22, 26, 13], [48, 40, 16], [30, 55, 11], [56, 20, 9]]) {
    ctx.beginPath(); ctx.arc(px + bx, py + by, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#e8dd9a';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SILT MIRE', px + t / 2, py + t - 7);
}
function drawBreach(ctx, px, py, t, time) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(px, py, t, t);
  ctx.strokeStyle = '#ff5c7a'; ctx.lineWidth = 3;
  ctx.beginPath();
  const cx = px + t / 2, cy = py + t / 2;
  for (let i = 0; i <= 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const r = 24 + ((i * 7) % 9);
    const vx = cx + Math.cos(angle) * r, vy = cy + Math.sin(angle) * r * 0.8;
    if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
  }
  ctx.stroke();
  ctx.fillStyle = '#ff8fa5';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚠ BREACH', cx, py + t - 6);
  ctx.fillStyle = 'rgba(87,230,255,' + (0.35 + 0.25 * Math.sin(time / 300)) + ')';
  ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
}

export function drawBoard(ctx, state, overlays, time) {
  const t = BOARD.tile;
  ctx.fillStyle = '#141a33';
  ctx.fillRect(BOARD.x - 8, BOARD.y - 8, COLS * t + 16, ROWS * t + 16);
  ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3;
  ctx.strokeRect(BOARD.x - 8, BOARD.y - 8, COLS * t + 16, ROWS * t + 16);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const px = BOARD.x + x * t, py = BOARD.y + y * t;
    const terrain = state.tiles[y][x];
    if (terrain === 'flooded') drawFloodedTile(ctx, px, py, t, time, x, y);
    else if (terrain === 'bulkhead') drawBulkhead(ctx, px, py, t);
    else if (terrain === 'mire') drawMire(ctx, px, py, t);
    else if (terrain === 'breach') drawBreach(ctx, px, py, t, time);
    else drawDryPlate(ctx, px, py, t, x, y);
    ctx.strokeStyle = 'rgba(10,12,28,0.65)'; ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, t - 1, t - 1);
  }
  // Threat first (red, under move blue) so both stay readable where they overlap.
  if (overlays.threat) {
    // A wash, not a blanket: the deck must stay readable under the threat.
    ctx.fillStyle = 'rgba(255,60,80,0.17)';
    ctx.strokeStyle = 'rgba(255,92,122,0.55)';
    ctx.lineWidth = 1.5;
    for (const key of overlays.threat) {
      const [x, y] = key.split(',').map(Number);
      ctx.fillRect(BOARD.x + x * t + 3, BOARD.y + y * t + 3, t - 6, t - 6);
      ctx.strokeRect(BOARD.x + x * t + 3, BOARD.y + y * t + 3, t - 6, t - 6);
    }
  }
  if (overlays.moveTiles) {
    ctx.fillStyle = 'rgba(50,140,255,0.55)';
    ctx.strokeStyle = 'rgba(160,210,255,0.95)'; ctx.lineWidth = 2;
    for (const [x, y] of overlays.moveTiles) {
      ctx.fillRect(BOARD.x + x * t + 4, BOARD.y + y * t + 4, t - 8, t - 8);
      ctx.strokeRect(BOARD.x + x * t + 4, BOARD.y + y * t + 4, t - 8, t - 8);
    }
  }
  if (overlays.path && overlays.path.length > 1) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.setLineDash([2, 10]); ctx.lineCap = 'round';
    ctx.beginPath();
    overlays.path.forEach(([x, y], i) => {
      const [cx, cy] = tileCentre(x, y);
      if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
    });
    ctx.stroke(); ctx.setLineDash([]);
  }
  if (overlays.chainTiles) {
    ctx.strokeStyle = '#57e6ff'; ctx.lineWidth = 4;
    for (const key of overlays.chainTiles) {
      const [x, y] = key.split(',').map(Number);
      ctx.strokeRect(BOARD.x + x * t + 2, BOARD.y + y * t + 2, t - 4, t - 4);
    }
  }
  for (const unit of state.units) {
    if (unit.hp > 0 && unit.telegraph) {
      const [tx, ty] = unit.telegraph;
      ctx.fillStyle = 'rgba(255,40,60,0.45)';
      ctx.fillRect(BOARD.x + tx * t + 2, BOARD.y + ty * t + 2, t - 4, t - 4);
      ctx.strokeStyle = '#ff2233'; ctx.lineWidth = 4;
      ctx.strokeRect(BOARD.x + tx * t + 2, BOARD.y + ty * t + 2, t - 4, t - 4);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('⚠ SLAM', BOARD.x + tx * t + t / 2, BOARD.y + ty * t + t - 8);
    }
  }
  if (overlays.hoverTile) {
    const [x, y] = overlays.hoverTile;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.strokeRect(BOARD.x + x * t + 2, BOARD.y + y * t + 2, t - 4, t - 4);
  }
  if (overlays.trajectory) {
    const [ax, ay] = tileCentre(overlays.trajectory[0], overlays.trajectory[1]);
    const [bx, by] = tileCentre(overlays.trajectory[2], overlays.trajectory[3]);
    ctx.strokeStyle = '#ffd75c'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + bx) / 2, Math.min(ay, by) - 46, bx, by);
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#ff5c7a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(bx, by, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 38, by); ctx.lineTo(bx - 18, by);
    ctx.moveTo(bx + 18, by); ctx.lineTo(bx + 38, by);
    ctx.moveTo(bx, by - 38); ctx.lineTo(bx, by - 18);
    ctx.moveTo(bx, by + 18); ctx.lineTo(bx, by + 38);
    ctx.stroke();
  }
}
