import { DIRS, OPPOSITE, canGo } from './maze.js';

// An actor sits on tile (x, y) and travels `t` (0..1) toward the next tile in `dir`.
export function makeActor(pos, dir = 'left') {
  return { x: pos.x, y: pos.y, dir, t: 0, moving: false, straight: 0 };
}
export const actorPos = a => ({ x: a.x + DIRS[a.dir][0] * a.t, y: a.y + DIRS[a.dir][1] * a.t });

// Advance `dist` tiles. `choose(actor)` is called each time the actor is exactly on a tile
// and returns the direction to take (or null to stop). `onTile(actor)` fires on arrival.
export function advance(actor, dist, choose, onTile) {
  let guard = 8;
  while (dist > 1e-6 && guard--) {
    if (actor.t === 0) {
      const d = choose(actor);
      actor.moving = !!d;
      if (!d) { actor.straight = 0; return; }
      if (d === OPPOSITE[actor.dir]) actor.straight = 0;
      else if (d !== actor.dir) actor.straight = Math.max(0, actor.straight - (actor.turnLoss ?? Infinity)); // turns cost momentum
      actor.dir = d;
    }
    const step = Math.min(dist, 1 - actor.t);
    actor.t += step;
    dist -= step;
    if (actor.t >= 1 - 1e-9) {
      actor.x += DIRS[actor.dir][0];
      actor.y += DIRS[actor.dir][1];
      actor.t = 0;
      actor.straight++;
      onTile && onTile(actor);
    }
  }
}

// Reversing mid-tile is always allowed: swap ends of the edge.
export function reverse(actor) {
  if (actor.t > 0) {
    actor.x += DIRS[actor.dir][0];
    actor.y += DIRS[actor.dir][1];
    actor.t = 1 - actor.t;
  }
  actor.dir = OPPOSITE[actor.dir];
  actor.straight = 0;
}

// The player only moves while a direction is held (or while a dash carries them forward).
export function playerChooser(world, input, dashing = () => false) {
  return a => {
    if (input.want && canGo(world, a.x, a.y, input.want)) return input.want;
    if (dashing() && canGo(world, a.x, a.y, a.dir)) return a.dir;
    return null;
  };
}

// Enemy AI. `want(g, row, player)` returns a target tile, or null to pick a random exit; 'idle' stands still.
export const BEHAVIOURS = {
  wander: () => null,
  chase: (g, row, p) => (p.dist <= row.sight ? { x: p.x, y: p.y } : null),
  ambush: (g, row, p) => (p.dist <= row.sight ? { x: p.x + DIRS[p.dir][0] * row.ahead, y: p.y + DIRS[p.dir][1] * row.ahead } : null),
  lurk: (g, row, p) => (p.dist <= row.sight ? { x: p.x, y: p.y } : 'idle'),
};

export function enemyChooser(world, rowOrFn, getPlayer) {
  return g => {
    const row = typeof rowOrFn === 'function' ? rowOrFn() : rowOrFn;
    const pl = getPlayer();
    const p = { ...pl, dist: Math.hypot(pl.x - g.x, pl.y - g.y) };
    const flee = pl.power > 0 && p.dist <= 12; // powered-up player: enemies panic
    const target = flee ? 'flee' : BEHAVIOURS[row.behaviour](g, row, p);
    if (target === 'idle') return null;
    let opts = Object.keys(DIRS).filter(d => canGo(world, g.x, g.y, d) && d !== OPPOSITE[g.dir]);
    if (!opts.length) opts = Object.keys(DIRS).filter(d => canGo(world, g.x, g.y, d));
    if (!opts.length) return null;
    if (target === 'flee') {
      let far = opts[0], farD = -1;
      for (const d of opts) { const dd = (g.x + DIRS[d][0] - pl.x) ** 2 + (g.y + DIRS[d][1] - pl.y) ** 2; if (dd > farD) { farD = dd; far = d; } }
      return far;
    }
    if (!target) return opts[Math.floor(Math.random() * opts.length)];
    let best = opts[0], bestD = Infinity;
    for (const d of opts) {
      const nx = g.x + DIRS[d][0], ny = g.y + DIRS[d][1];
      const dd = (nx - target.x) ** 2 + (ny - target.y) ** 2;
      if (dd < bestD) { bestD = dd; best = d; }
    }
    return best;
  };
}
