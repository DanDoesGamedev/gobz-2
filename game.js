// Entry point. Content lives in data/*.json, logic in js/.
import { createWorld } from './js/world.js';
import { DIRS, OPPOSITE } from './js/maze.js';
import { makeActor, actorPos, advance, reverse, playerChooser } from './js/actors.js';

const load = f => fetch('data/' + f).then(r => r.json());
const [tunables, rooms, biomes, perkRows] = await Promise.all([load('tunables.json'), load('rooms.json'), load('biomes.json'), load('perks.json')]);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);

const game = { screen: 'title', world: null, player: null, input: { want: null }, dashing: false, score: 0, depth: 0, seed: 0, level: 1, xp: 0, pips: 0, rerolls: 0, perks: [], pending: 0, offer: [], cam: { x: 0, y: 0 } };
window.gobz = game; // for tests

function newRun() {
  const param = Number(new URLSearchParams(location.search).get('seed'));
  game.seed = param || (Math.random() * 2 ** 31) | 0;
  game.world = createWorld({ rooms, biomes, tunables, seed: game.seed });
  game.player = makeActor({ x: 3, y: 3 }, 'right');
  game.player.moving = false;
  game.input.want = null;
  Object.assign(game, { score: 0, depth: 0, dashing: false, level: 1, xp: 0, pips: 0, rerolls: tunables.rerolls, perks: [], pending: 0, offer: [] });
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

// A stat is its tunable with every active perk's add/mul applied (add first, then mul).
function stat(name) {
  let v = tunables[name];
  for (const p of game.perks) v += p.mods[name]?.add || 0;
  for (const p of game.perks) v *= p.mods[name]?.mul ?? 1;
  return name === 'dashAfter' ? Math.max(1, v) : v;
}
const xpNeeded = level => tunables.xpBase + tunables.xpGrowth * (level - 1);

function gainPip() {
  game.score += tunables.pipScore;
  game.pips++;
  if (game.pips % tunables.rerollEvery === 0) game.rerolls++;
  game.xp += tunables.pipXp * stat('xpMul');
  while (game.xp >= xpNeeded(game.level)) { game.xp -= xpNeeded(game.level); game.level++; game.pending++; }
}

function rollOffer() {
  game.offer = [...perkRows].sort(() => Math.random() - 0.5).slice(0, 3);
  const box = $('perkChoices');
  box.replaceChildren(...game.offer.map(p => {
    const b = document.createElement('button');
    b.className = 'perk';
    b.dataset.perk = p.id;
    b.innerHTML = `<b>${p.icon} ${p.name}</b><br><small>${p.text}</small>`;
    b.addEventListener('click', () => pickPerk(p));
    return b;
  }));
  $('btnReroll').textContent = `Reroll (${game.rerolls})`;
  $('btnReroll').disabled = game.rerolls <= 0;
}
function openPerks() {
  game.screen = 'perk';
  rollOffer();
  $('perkLevel').textContent = game.level - game.pending + 1;
  $('perkPick').hidden = false;
}
function pickPerk(p) {
  game.perks.push(p);
  game.pending--;
  $('perkPick').hidden = true;
  if (game.pending > 0) return openPerks();
  game.screen = 'play';
  hud();
}
$('btnReroll').addEventListener('click', () => { if (game.rerolls > 0) { game.rerolls--; rollOffer(); } });

let hudKey = '';
function hud() {
  const b0 = game.world && game.world.biomeAtTile(game.player.x, game.player.y);
  const key = [game.level, Math.round(game.xp * 10), game.score, game.depth, game.perks.length, b0 && b0.id].join('|');
  if (key === hudKey) return;
  hudKey = key;
  $('level').textContent = game.level;
  $('xpFill').style.width = Math.min(100, (game.xp / xpNeeded(game.level)) * 100) + '%';
  $('perkIcons').textContent = game.perks.map(p => p.icon).join('');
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
  game.dashing = player.straight >= stat('dashAfter');
  const speed = stat('playerSpeed') * (game.dashing ? stat('dashMult') : 1);
  advance(player, speed * dt, playerChooser(world, game.input), p => {
    if (world.takePip(p.x, p.y)) gainPip();
    const ring = world.ringAtTile(p.x, p.y);
    if (ring > game.depth) { game.depth = ring; game.score += tunables.depthBonus; }
    world.around(p.x, p.y, tunables.loadRadius, tunables.keepRadius);
    hud();
  });
  const pp = actorPos(player), d = DIRS[player.dir];
  const mag = stat('magnet');
  if (mag > 0) {
    const r = Math.ceil(mag), tx = Math.round(pp.x), ty = Math.round(pp.y);
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.hypot(tx + dx - pp.x, ty + dy - pp.y) <= mag && world.hasPip(tx + dx, ty + dy) && world.takePip(tx + dx, ty + dy)) gainPip();
    }
  }
  hud();
  if (game.pending > 0) { openPerks(); return; }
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
