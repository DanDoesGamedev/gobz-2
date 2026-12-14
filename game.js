// Entry point. Content lives in data/*.json, logic in js/.
import { createWorld } from './js/world.js';
import { DIRS, OPPOSITE } from './js/maze.js';
import { makeActor, actorPos, advance, reverse, playerChooser } from './js/actors.js';

const load = f => fetch('data/' + f).then(r => r.json());
const [tunables, rooms, biomes] = await Promise.all([load('tunables.json'), load('rooms.json'), load('biomes.json')]);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);

const game = { screen: 'title', world: null, player: null, input: { want: null }, dashing: false, score: 0, depth: 0, seed: 0, cam: { x: 0, y: 0 } };
window.gobz = game; // for tests

function newRun() {
  const param = Number(new URLSearchParams(location.search).get('seed'));
  game.seed = param || (Math.random() * 2 ** 31) | 0;
  game.world = createWorld({ rooms, biomes, tunables, seed: game.seed });
  game.player = makeActor({ x: 3, y: 3 }, 'right');
  game.player.moving = false;
  game.input.want = null;
  game.score = 0; game.depth = 0; game.dashing = false;
  game.world.around(3, 3, tunables.loadRadius, tunables.keepRadius);
  game.cam = { x: 3, y: 3 };
}

function play() {
  newRun();
  game.screen = 'play';
  $('title').hidden = true;
  $('over').hidden = true;
  hud();
}
$('btnPlay').addEventListener('click', play);
$('btnAgain').addEventListener('click', play);

function hud() {
  $('score').textContent = game.score;
  $('depth').textContent = game.depth;
  const b = game.world && game.world.biomeAtTile(game.player.x, game.player.y);
  $('biome').textContent = b ? b.name : '';
}

// --- input: keyboard + touch swipe -------------------------------------------------
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
function steer(dir) {
  game.input.want = dir;
  const p = game.player;
  if (p && game.screen === 'play' && p.t > 0 && dir === OPPOSITE[p.dir]) reverse(p);
}
addEventListener('keydown', e => {
  if (KEYS[e.code]) { steer(KEYS[e.code]); e.preventDefault(); }
  if ((e.code === 'Enter' || e.code === 'Space') && game.screen === 'title') play();
});
let touch = null;
canvas.addEventListener('touchstart', e => { const t = e.touches[0]; touch = { x: t.clientX, y: t.clientY }; e.preventDefault(); }, { passive: false });
canvas.addEventListener('touchmove', e => {
  if (!touch) return;
  const t = e.touches[0], dx = t.clientX - touch.x, dy = t.clientY - touch.y;
  if (Math.hypot(dx, dy) >= tunables.swipePx) {
    steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    touch = { x: t.clientX, y: t.clientY }; // re-anchor so one long drag can steer repeatedly
  }
  e.preventDefault();
}, { passive: false });
canvas.addEventListener('touchend', () => { touch = null; });

// --- simulation --------------------------------------------------------------------
function update(dt) {
  if (game.screen !== 'play') return;
  const { world, player } = game;
  game.dashing = player.straight >= tunables.dashAfter;
  const speed = tunables.playerSpeed * (game.dashing ? tunables.dashMult : 1);
  advance(player, speed * dt, playerChooser(world, game.input), p => {
    if (world.takePip(p.x, p.y)) game.score += tunables.pipScore;
    const ring = world.ringAtTile(p.x, p.y);
    if (ring > game.depth) { game.depth = ring; game.score += tunables.depthBonus; }
    world.around(p.x, p.y, tunables.loadRadius, tunables.keepRadius);
    hud();
  });
  const pp = actorPos(player), d = DIRS[player.dir];
  const lead = player.moving ? tunables.camLead * (game.dashing ? 1.5 : 1) : 0;
  const k = 1 - Math.exp(-tunables.camSmooth * dt);
  game.cam.x += (pp.x + d[0] * lead - game.cam.x) * k;
  game.cam.y += (pp.y + d[1] * lead - game.cam.y) * k;
}

// --- render ------------------------------------------------------------------------
let cell = 24;
function resize() {
  const dpr = devicePixelRatio || 1;
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  cell = Math.max(8, Math.round(Math.min(canvas.width, canvas.height) / tunables.viewTiles));
}
addEventListener('resize', resize);

function draw() {
  ctx.fillStyle = tunables.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const { world, cam } = game;
  if (!world) return;
  const ox = canvas.width / 2 - (cam.x + 0.5) * cell, oy = canvas.height / 2 - (cam.y + 0.5) * cell;
  const x0 = Math.floor(-ox / cell), x1 = Math.ceil((canvas.width - ox) / cell);
  const y0 = Math.floor(-oy / cell), y1 = Math.ceil((canvas.height - oy) / cell);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = world.chunkAt(x, y), b = c.biome, px = ox + x * cell, py = oy + y * cell;
    if (world.isWall(x, y)) {
      ctx.fillStyle = b.wall; ctx.fillRect(px, py, cell, cell);
      ctx.strokeStyle = b.edge; ctx.globalAlpha = 0.35; ctx.lineWidth = Math.max(1, cell / 16);
      ctx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1); ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = b.floor; ctx.fillRect(px, py, cell, cell);
      if (c.pips.has(x + ',' + y)) {
        ctx.fillStyle = b.pip;
        ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.arc(px + cell / 2, py + cell / 2, cell * 0.22, 0, 7); ctx.fill();
        ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(px + cell / 2, py + cell / 2, cell * 0.11, 0, 7); ctx.fill();
      }
    }
  }
  const pp = actorPos(game.player), cx = ox + (pp.x + 0.5) * cell, cy = oy + (pp.y + 0.5) * cell, d = DIRS[game.player.dir];
  if (game.dashing) for (let i = 1; i <= 3; i++) {
    ctx.globalAlpha = 0.3 / i; ctx.fillStyle = tunables.dashColor;
    ctx.beginPath(); ctx.arc(cx - d[0] * i * cell * 0.45, cy - d[1] * i * cell * 0.45, cell * 0.4, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = game.dashing ? tunables.dashColor : tunables.player;
  ctx.beginPath(); ctx.arc(cx, cy, cell * 0.4, 0, 7); ctx.fill();
  ctx.fillStyle = '#070b18';
  ctx.beginPath(); ctx.arc(cx + d[0] * cell * 0.17, cy + d[1] * cell * 0.17 - cell * 0.05, cell * 0.08, 0, 7); ctx.fill();
}

newRun(); // show the world behind the title
resize();
let last = performance.now();
function frame(now) {
  update(Math.min(0.05, (now - last) / 1000));
  last = now;
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
