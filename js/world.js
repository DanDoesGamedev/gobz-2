// Endless maze built from 7x7 chunks. Each chunk = a room template (5x5 interior, rotated/mirrored)
// inside a wall ring with a door at the middle of each edge. Everything is deterministic from the seed.
export const CHUNK = 7;
const MID = 3;

function h32(x) {
  x ^= x >>> 16; x = Math.imul(x, 0x7feb352d); x ^= x >>> 15; x = Math.imul(x, 0x846ca68b); x ^= x >>> 16;
  return x >>> 0;
}
const hash = (seed, cx, cy, salt) => h32(h32(h32((seed ^ Math.imul(salt, 0x9e3779b1)) >>> 0) + cx) + Math.imul(cy, 0x85ebca6b));
function mulberry(a) {
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const floorDiv = (a, b) => Math.floor(a / b);
const sign = Math.sign;

const DOORS = { up: [MID, 0], down: [MID, CHUNK - 1], left: [0, MID], right: [CHUNK - 1, MID] };
const STEP = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export function createWorld({ rooms, biomes, tunables, seed }) {
  const chunks = new Map();
  const eaten = new Set();

  const parent = (cx, cy) => {
    if (!cx && !cy) return null;
    if (!cy) return [cx - sign(cx), 0];
    if (!cx) return [0, cy - sign(cy)];
    return hash(seed, cx, cy, 7) & 1 ? [cx - sign(cx), cy] : [cx, cy - sign(cy)];
  };
  const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];

  // An edge is open if it is on the spanning tree toward the origin (so the world is always connected), or by chance.
  function edgeOpen(cx, cy, dir) {
    const nx = cx + STEP[dir][0], ny = cy + STEP[dir][1];
    if (same(parent(cx, cy), [nx, ny]) || same(parent(nx, ny), [cx, cy])) return true;
    const lo = dir === 'right' || dir === 'down' ? [cx, cy] : [nx, ny];
    const axis = dir === 'left' || dir === 'right' ? 101 : 102;
    return hash(seed, lo[0], lo[1], axis) / 4294967296 < tunables.loopChance;
  }

  const ring = (cx, cy) => Math.max(Math.abs(cx), Math.abs(cy));
  const biomeAt = (cx, cy) => biomes[Math.floor(ring(cx, cy) / tunables.biomeSpan) % biomes.length];

  function transform(rows, rnd) {
    let g = rows.map(r => [...r]);
    if (rnd() < 0.5) g = g.map(r => r.reverse());
    for (let n = Math.floor(rnd() * 4); n > 0; n--) g = g[0].map((_, x) => g.map(r => r[x]).reverse());
    return g;
  }

  function pickRoom(rnd, forceOpen) {
    if (forceOpen) return rooms.find(r => r.id === 'open');
    const total = rooms.reduce((s, r) => s + r.weight, 0);
    let t = rnd() * total;
    return rooms.find(r => (t -= r.weight) < 0) || rooms[0];
  }

  function build(cx, cy) {
    const rnd = mulberry(hash(seed, cx, cy, 1));
    const start = !cx && !cy;
    const inner = transform(pickRoom(rnd, start).rows, rnd);
    const grid = [];
    for (let y = 0; y < CHUNK; y++) {
      grid[y] = [];
      for (let x = 0; x < CHUNK; x++) {
        const edge = x === 0 || y === 0 || x === CHUNK - 1 || y === CHUNK - 1;
        grid[y][x] = edge ? true : inner[y - 1][x - 1] === '#';
      }
    }
    for (const dir of Object.keys(DOORS)) if (edgeOpen(cx, cy, dir)) grid[DOORS[dir][1]][DOORS[dir][0]] = false;
    // gate tiles just inside each door must be open or the door leads nowhere
    for (const [x, y] of [[MID, 1], [MID, CHUNK - 2], [1, MID], [CHUNK - 2, MID]]) grid[y][x] = false;
    const pips = new Set(), floor = [];
    for (let y = 0; y < CHUNK; y++) for (let x = 0; x < CHUNK; x++) {
      if (grid[y][x]) continue;
      const wx = cx * CHUNK + x, wy = cy * CHUNK + y, key = wx + ',' + wy;
      floor.push({ x: wx, y: wy });
      const isStart = start && x === MID && y === MID;
      if (!isStart && !eaten.has(key) && rnd() < tunables.pipDensity) pips.add(key);
    }
    const biome = biomeAt(cx, cy), traps = new Map();
    const reserved = new Set(['3,0', '3,6', '0,3', '6,3', '3,1', '3,5', '1,3', '5,3', '3,3']);
    if (!start && biome.traps) {
      for (let i = 0; i < tunables.trapsPerChunk; i++) {
        if (rnd() >= Math.min(tunables.trapMax, tunables.trapBase + tunables.trapPerRing * ring(cx, cy)) - i * 0.2) continue;
        const f = floor[Math.floor(rnd() * floor.length)];
        if (reserved.has(`${f.x - cx * CHUNK},${f.y - cy * CHUNK}`)) continue;
        traps.set(f.x + ',' + f.y, { type: biome.traps[Math.floor(rnd() * biome.traps.length)], phase: rnd() * tunables.spikeCycle });
      }
    }
    return { cx, cy, grid, pips, floor, traps, biome, ring: ring(cx, cy) };
  }

  const world = {
    seed, eaten,
    rng: (cx, cy, salt) => mulberry(hash(seed, cx, cy, salt)),
    chunk(cx, cy) {
      const k = cx + ',' + cy;
      let c = chunks.get(k);
      if (!c) { c = build(cx, cy); chunks.set(k, c); world.onLoad && world.onLoad(c); }
      return c;
    },
    chunkAt: (x, y) => world.chunk(floorDiv(x, CHUNK), floorDiv(y, CHUNK)),
    isWall(x, y) {
      const c = world.chunkAt(x, y);
      return c.grid[y - c.cy * CHUNK][x - c.cx * CHUNK];
    },
    trapAt: (x, y) => world.chunkAt(x, y).traps.get(x + ',' + y),
    hasPip(x, y) { return world.chunkAt(x, y).pips.has(x + ',' + y); },
    takePip(x, y) {
      const key = x + ',' + y;
      if (!world.chunkAt(x, y).pips.delete(key)) return false;
      eaten.add(key);
      return true;
    },
    biomeAtTile: (x, y) => world.chunkAt(x, y).biome,
    ringAtTile: (x, y) => world.chunkAt(x, y).ring,
    // load everything within `radius` chunks of a tile, drop everything farther than `keep`
    around(x, y, radius, keep) {
      const cx = floorDiv(x, CHUNK), cy = floorDiv(y, CHUNK);
      for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) world.chunk(cx + dx, cy + dy);
      for (const [k, c] of chunks) {
        if (Math.max(Math.abs(c.cx - cx), Math.abs(c.cy - cy)) > keep) { chunks.delete(k); world.onUnload && world.onUnload(c); }
      }
    },
    get loaded() { return chunks.size; },
  };
  return world;
}
