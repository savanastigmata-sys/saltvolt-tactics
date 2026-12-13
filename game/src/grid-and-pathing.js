// Grid and pathing: terrain, movement ranges, paths, threat ranges and the
// flooded-tile connectivity the Surge Chain combo depends on.

export const COLS = 10;
export const ROWS = 8;

export const TERRAIN = {
  dry:      { label: 'DRY DECK',  moveCost: 1,        passable: true,  conducts: false },
  flooded:  { label: 'FLOODED',   moveCost: 1,        passable: true,  conducts: true },
  bulkhead: { label: 'BULKHEAD',  moveCost: Infinity, passable: false, conducts: false },
  mire:     { label: 'SILT MIRE', moveCost: 2,        passable: true,  conducts: false },
  breach:   { label: 'HULL BREACH', moveCost: Infinity, passable: false, conducts: false },
};
const CHAR_TO_TERRAIN = { '.': 'dry', '~': 'flooded', '#': 'bulkhead', 'm': 'mire', 'O': 'breach' };

export function parseDeckRows(rows) {
  const tiles = [];
  for (let y = 0; y < ROWS; y++) {
    const row = [];
    for (let x = 0; x < COLS; x++) row.push(CHAR_TO_TERRAIN[rows[y][x]] || 'dry');
    tiles.push(row);
  }
  return tiles;
}
export function inBounds(x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS; }
export function terrainAt(state, x, y) { return inBounds(x, y) ? state.tiles[y][x] : 'bulkhead'; }
export function manhattan(ax, ay, bx, by) { return Math.abs(ax - bx) + Math.abs(ay - by); }
export function unitAt(state, x, y) {
  return state.units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
}
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Dijkstra over terrain costs; occupied tiles block, the mover's own tile is free.
export function computeMoveRange(state, unit, movePoints) {
  const dist = new Map();
  const cameFrom = new Map();
  const key = (x, y) => x + ',' + y;
  dist.set(key(unit.x, unit.y), 0);
  const frontier = [[0, unit.x, unit.y]];
  while (frontier.length) {
    frontier.sort((a, b) => a[0] - b[0]);
    const [cost, x, y] = frontier.shift();
    if (cost > dist.get(key(x, y))) continue;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (!inBounds(nx, ny)) continue;
      const terrain = TERRAIN[terrainAt(state, nx, ny)];
      if (!terrain.passable) continue;
      const occupant = unitAt(state, nx, ny);
      if (occupant && occupant.id !== unit.id) continue;
      const nextCost = cost + terrain.moveCost;
      if (nextCost > movePoints) continue;
      if (nextCost < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), nextCost);
        cameFrom.set(key(nx, ny), [x, y]);
        frontier.push([nextCost, nx, ny]);
      }
    }
  }
  return { dist, cameFrom };
}

export function pathToTile(range, unit, tx, ty) {
  const key = (x, y) => x + ',' + y;
  if (!range.dist.has(key(tx, ty))) return null;
  const path = [[tx, ty]];
  let [x, y] = [tx, ty];
  while (!(x === unit.x && y === unit.y)) {
    const prev = range.cameFrom.get(key(x, y));
    if (!prev) return null;
    [x, y] = prev;
    path.push([x, y]);
  }
  return path.reverse();
}

// Every tile an enemy could strike next turn: move range expanded by weapon range.
export function computeThreatTiles(state, enemies, classOf) {
  const threat = new Set();
  for (const enemy of enemies) {
    if (enemy.hp <= 0) continue;
    const spec = classOf(enemy);
    const reach = computeMoveRange(state, enemy, enemy.rooted ? 0 : spec.move);
    for (const key of reach.dist.keys()) {
      const [x, y] = key.split(',').map(Number);
      for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
        const d = manhattan(x, y, tx, ty);
        if (d >= spec.minRange && d <= spec.maxRange) threat.add(tx + ',' + ty);
      }
    }
  }
  return threat;
}

// Flood-fill of connected flooded tiles touching a start tile (Surge Chain).
export function connectedFloodedTiles(state, startX, startY) {
  const seen = new Set();
  if (terrainAt(state, startX, startY) !== 'flooded') return seen;
  const stack = [[startX, startY]];
  while (stack.length) {
    const [x, y] = stack.pop();
    const key = x + ',' + y;
    if (seen.has(key) || !inBounds(x, y)) continue;
    if (terrainAt(state, x, y) !== 'flooded') continue;
    seen.add(key);
    for (const [dx, dy] of DIRS) stack.push([x + dx, y + dy]);
  }
  return seen;
}

export function hasBulkheadCover(state, unit) {
  return DIRS.some(([dx, dy]) => terrainAt(state, unit.x + dx, unit.y + dy) === 'bulkhead');
}

// One knockback step; returns what the victim slammed into, if anything.
export function knockbackStep(state, unit, dx, dy) {
  const nx = unit.x + dx, ny = unit.y + dy;
  const terrain = terrainAt(state, nx, ny);
  if (terrain === 'breach') return 'breach';
  if (!inBounds(nx, ny) || terrain === 'bulkhead' || unitAt(state, nx, ny)) return 'crush';
  unit.x = nx; unit.y = ny;
  return 'moved';
}
