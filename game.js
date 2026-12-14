// Entry point. Content lives in data/*.json, logic in js/.
import { parseMaze, DIRS } from './js/maze.js';
import { makeActor, actorPos, advance, reverse, playerChooser, ghostChooser } from './js/actors.js';

const load = f => fetch('data/' + f).then(r => r.json());
const [tunables, levels, ghostRows, perkRows] = await Promise.all([load('tunables.json'), load('levels.json'), load('ghosts.json'), load('perks.json')]);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);

const game = { screen: 'title', maze: null, player: null, ghosts: [], input: { want: null }, dashing: false, pause: 0, score: 0, lives: 0, perks: [], mazeNum: 1, best: Number(localStorage.getItem('gobz:best')) || 0 };
window.gobz = game; // for tests

function startMaze() {
  game.maze = parseMaze(levels[0]);
  resetPositions();
}

// A stat is its tunable with every active perk's add/mul applied (add first, then mul).
function stat(name) {
  let v = tunables[name];
  for (const p of game.perks) v += p.mods[name]?.add || 0;
  for (const p of game.perks) v *= p.mods[name]?.mul ?? 1;
  return name === 'dashAfter' ? Math.max(1, v) : v;
}

function offerPerks() {
  const pool = [...perkRows].sort(() => Math.random() - 0.5).slice(0, 3);
  const box = $('perkChoices');
  box.replaceChildren(...pool.map(p => {
    const b = document.createElement('button');
    b.className = 'perk';
    b.dataset.perk = p.id;
    b.innerHTML = `<b>${p.icon} ${p.name}</b><br><small>${p.text}</small>`;
    b.addEventListener('click', () => pickPerk(p));
    return b;
  }));
  game.screen = 'perk';
  $('perkPick').hidden = false;
}

function pickPerk(p) {
  game.perks.push(p);
  if (p.mods.lives) game.lives += p.mods.lives.add || 0;
  $('perkPick').hidden = true;
  game.mazeNum++;
  startMaze();
  game.screen = 'play';
  hud();
}

function resetPositions() {
  const maze = game.maze;
  game.player = makeActor(maze.player, 'left');
  game.player.moving = false;
  game.ghosts = maze.ghosts.slice(0, ghostRows.length).map((pos, i) => {
    const row = ghostRows[i];
    const a = makeActor(pos, 'up');
    a.row = row;
    a.choose = ghostChooser(maze, row, () => ({ tile: { x: game.player.x, y: game.player.y }, dir: game.player.dir }));
    return a;
  });
  game.input.want = null;
  game.dashing = false;
}

function play() {
  game.score = 0; game.lives = tunables.lives; game.mazeNum = 1; game.pause = 0; game.perks = [];
  startMaze();
  game.screen = 'play';
  $('title').hidden = true;
  $('over').hidden = true;
  hud();
}
$('btnPlay').addEventListener('click', play);
$('btnAgain').addEventListener('click', play);

function hud() {
  $('score').textContent = game.score;
  $('lives').textContent = '♥'.repeat(Math.max(0, game.lives));
  $('mazeNum').textContent = game.mazeNum;
  $('perkIcons').textContent = game.perks.map(p => p.icon).join('');
}

function gameOver() {
  game.screen = 'over';
  if (game.score > game.best) { game.best = game.score; localStorage.setItem('gobz:best', game.best); }
  $('finalScore').textContent = game.score;
  $('bestScore').textContent = game.best;
  $('over').hidden = false;
}

// --- input: keyboard + touch swipe -------------------------------------------------
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
function steer(dir) {
  game.input.want = dir;
  const p = game.player;
  if (p && game.screen === 'play' && p.t > 0 && dir === { up: 'down', down: 'up', left: 'right', right: 'left' }[p.dir]) reverse(p);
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
  if (game.pause > 0) {
    game.pause -= dt;
    if (game.pause <= 0 && game.maze.pips.size === 0) offerPerks();
    return;
  }
  const { maze, player } = game;
  const ramp = Math.min(tunables.ghostRampMax, 1 + tunables.ghostRamp * (game.mazeNum - 1));
  const dashing = player.straight >= stat('dashAfter');
  game.dashing = dashing;
  const speed = stat('playerSpeed') * (dashing ? stat('dashMult') : 1);
  advance(player, speed * dt, playerChooser(maze, game.input), p => {
    if (maze.pips.delete(p.x + ',' + p.y)) { game.score += tunables.pipScore; hud(); }
  });
  for (const g of game.ghosts) advance(g, tunables.ghostSpeed * ramp * g.row.speedMult * dt, g.choose);
  if (maze.pips.size === 0) {
    game.score += tunables.clearBonus; hud();
    game.pause = tunables.clearPause;
    return;
  }
  const pp = actorPos(player);
  if (game.ghosts.some(g => { const gp = actorPos(g); return Math.hypot(gp.x - pp.x, gp.y - pp.y) < tunables.hitRadius; })) {
    game.lives--; hud();
    if (game.lives <= 0) return gameOver();
    game.pause = tunables.respawnPause;
    resetPositions();
  }
}

// --- render ------------------------------------------------------------------------
let view = { cell: 16, ox: 0, oy: 0 };
function resize() {
  const dpr = devicePixelRatio || 1;
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  if (!game.maze) return;
  const top = 48 * dpr; // room for the Quit link
  const cell = Math.floor(Math.min(canvas.width / game.maze.w, (canvas.height - top) / game.maze.h));
  view = { cell, ox: Math.floor((canvas.width - cell * game.maze.w) / 2), oy: Math.floor(top + (canvas.height - top - cell * game.maze.h) / 2) };
}
addEventListener('resize', resize);

function draw() {
  ctx.fillStyle = tunables.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const { maze } = game;
  if (!maze) return;
  const { cell, ox, oy } = view;
  ctx.fillStyle = tunables.wall;
  for (let y = 0; y < maze.h; y++) for (let x = 0; x < maze.w; x++) {
    if (maze.walls[y][x]) ctx.fillRect(ox + x * cell + 1, oy + y * cell + 1, cell - 2, cell - 2);
  }
  ctx.fillStyle = tunables.pip;
  for (const k of maze.pips) {
    const [x, y] = k.split(',').map(Number);
    ctx.beginPath(); ctx.arc(ox + (x + 0.5) * cell, oy + (y + 0.5) * cell, cell * 0.12, 0, 7); ctx.fill();
  }
  for (const g of game.ghosts) blob(actorPos(g), g.row.color, 0.42, g.dir);
  const pp = actorPos(game.player);
  if (game.dashing) { // dash trail
    const d = DIRS[game.player.dir];
    for (let i = 1; i <= 3; i++) {
      ctx.globalAlpha = 0.25 / i;
      blob({ x: pp.x - d[0] * i * 0.45, y: pp.y - d[1] * i * 0.45 }, tunables.dashColor, 0.42);
    }
    ctx.globalAlpha = 1;
  }
  blob(pp, game.dashing ? tunables.dashColor : tunables.player, 0.42, game.player.dir);
}
function blob(p, color, r, dir) {
  const { cell, ox, oy } = view;
  const cx = ox + (p.x + 0.5) * cell, cy = oy + (p.y + 0.5) * cell;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(cx, cy, cell * r, 0, 7); ctx.fill();
  if (dir) { // eye shows heading
    ctx.fillStyle = '#070b18';
    ctx.beginPath(); ctx.arc(cx + DIRS[dir][0] * cell * 0.18, cy + DIRS[dir][1] * cell * 0.18 - cell * 0.05, cell * 0.08, 0, 7); ctx.fill();
  }
}

startMaze(); // show the maze behind the title
resize();
let last = performance.now();
function frame(now) {
  update(Math.min(0.05, (now - last) / 1000));
  last = now;
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
