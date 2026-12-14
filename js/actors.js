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
      if (d !== actor.dir) actor.straight = 0;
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

export function playerChooser(world, input) {
  return a => {
    if (input.want && canGo(world, a.x, a.y, input.want)) return input.want;
    if (canGo(world, a.x, a.y, a.dir) && a.moving) return a.dir;
    return null;
  };
}

// Ghost targeting. Each behaviour returns a tile to head for, or null for "pick at random".
export const BEHAVIOURS = {
  chase: (g, row, p) => ({ x: p.x, y: p.y }),
  ambush: (g, row, p, pdir) => ({ x: p.x + DIRS[pdir][0] * row.ahead, y: p.y + DIRS[pdir][1] * row.ahead }),
  wander: () => null,
};

export function ghostChooser(maze, row, getPlayer) {
  return g => {
    let opts = Object.keys(DIRS).filter(d => canGo(maze, g.x, g.y, d) && d !== OPPOSITE[g.dir]);
    if (!opts.length) opts = [OPPOSITE[g.dir]];
    const { tile, dir } = getPlayer();
    const target = BEHAVIOURS[row.behaviour](g, row, tile, dir);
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
