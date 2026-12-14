// Generator test: every floor tile in a big area must be reachable from the start tile, for several seeds.
// Run: node scripts/test-world.mjs
import { readFileSync } from 'node:fs';
import { createWorld, CHUNK } from '../js/world.js';
const j = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url), 'utf8'));
const [rooms, biomes, tunables] = [j('rooms.json'), j('biomes.json'), j('tunables.json')];
let bad = 0;
for (const seed of [1, 2, 3, 12345, 987654321]) {
  const w = createWorld({ rooms, biomes, tunables, seed });
  const R = 8;
  for (let cy = -R; cy <= R; cy++) for (let cx = -R; cx <= R; cx++) w.chunk(cx, cy);
  const lim = (R + 1) * CHUNK, seen = new Set(['3,3']), q = [[3, 3]];
  let floor = 0;
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
      if (Math.abs(nx) > lim || Math.abs(ny) > lim || seen.has(k) || w.isWall(nx, ny)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  for (let y = -R * CHUNK; y < (R + 1) * CHUNK; y++) for (let x = -R * CHUNK; x < (R + 1) * CHUNK; x++) if (!w.isWall(x, y)) { floor++; if (!seen.has(x + ',' + y)) bad++; }
  console.log(`seed ${seed}: floor ${floor}, reachable ${seen.size}`);
}
if (bad) { console.error(`${bad} unreachable floor tiles`); process.exit(1); }
console.log('world OK');
