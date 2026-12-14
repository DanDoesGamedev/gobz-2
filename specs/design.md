# Gobz 2 — Design

> **One line:** an endless, procedurally generated Pac-Man roguelike: eat pips to level up, dash (3 straight tiles) to outrun and smash enemies, pick perks, go deeper through biomes.

| Status | Size | Players | Stack | Based on |
|---|---|---|---|---|
| live 1.2 | weekend + rebuild | solo | Vanilla JS + canvas + WebAudio | Pac-Man; old `gobz`, `gobz_2024`, Gobz 1 (itch, OGAM 2024); Drive "Gobz (Puckmazer) Design Document" |

**Kill if:** the dash isn't satisfying with no perks.

## 1. Core loop
Move through the endless maze → eat pips (XP) → level up → pick 1 of 3 perks (reroll available) → go deeper (new biome, harder enemies) → die → score, best, seed.

- **Hook:** 3 straight tiles = dash (speed ×1.7). Straight tiles build momentum; turns cost some, reversing or stopping resets it. Dashing through an enemy destroys it for free.
- **Fail state:** lose all hearts. **Endless by design** (answer on #16, Nova Drift as the inspiration).

## 2. World
- Chunks of 7×7 tiles; each is a 5×5 room template (`data/rooms.json`, rotated/mirrored) inside a wall ring with a door in the middle of each edge.
- Every chunk is connected to the origin chunk by a spanning rule (each chunk always opens toward the origin); other edges open by `loopChance`.
- Biome = `ring / biomeSpan` (ring = Chebyshev chunk distance from the start): Mossy Caves → Crypt → Magma Halls → Frost Warrens, repeating.
- Deterministic from `?seed=`. Chunks load around the player and unload beyond `keepRadius`.
- `node scripts/test-world.mjs` checks every floor tile is reachable for several seeds.

## 3. Content as data
| File | One row is | Key fields |
|---|---|---|
| `data/rooms.json` | a room template | `rows` (5×5), `weight` |
| `data/biomes.json` | a biome | colours, `enemies`, `traps`, `music`, `fx` (particle, tint, shimmer) |
| `data/enemies.json` | an enemy | `behaviour`, `speed`, `sight`, `hp`, `desc` (sprite per id in `js/sprites.js`) |
| `data/bodies.json` | an enemy body ability | Spiky, Charger, Blinker, Splitter |
| `data/perks.json` | a perk | `mods` (stat add/mul), optional `synergy` label |
| `data/characters.json` | a character | `start` perks, `unlock` goal |
| `data/mutators.json` | a mutator | multipliers, `behaviour`, `dark`, `icon` |
| `data/tunables.json` | feel constants | speeds, cooldowns, XP, light, enemy speed mul |

## 4. Rules
- **Move**: hold a direction (or drag on touch). Release to stop. Facing is always one of four directions.
- **Weapons**: Shoot (Space/J, fires facing) and Dash (Shift/K, short burst that damages what it touches). Both have cooldowns, shown on the touch buttons.
- **Perks** change stats read by either weapon: Autofire, Twin Shot, Piercing, Rapid Fire, Quick/Long Dash, Mines, Shockwave, Lance. Synergies: Kill Rush, Pip Charge (cooldowns), Trail Mines, Dash Volley, Shock Shots, Heavy Hitter.
- Pip = 10 score and 1 XP; level n needs `10 + 6(n-1)` XP. Rerolls: 3, +1 per 100 pips.
- **Contact**: costs a heart (1.2s invulnerable) unless dashing. Spiky bodies hurt dashers.
- **Light**: the maze is dim; you, enemies (a little) and modified enemies (more) light it. Biomes other than yours are muted and light up as you enter.
- **Library**: cards for enemies, bodies, mutators and perks; an enemy unlocks after 1s on screen.
- **Unlocks**: Dasher depth 3, Eyesac depth 5, Boomer 60 kills.

## 5. Screens
Title → Play ⇄ Perk pick → Game over → Play.

## 6. Prior art and sources
- `gobz` (Godot 3): the dash rule, pips. `gobz_2024` (Godot 4): 7×7 room chunks with biomes, drifting collectables. Gobz OGAM (itch).
- Drive design doc (2022, notes 2024): pickups, enemy body types, mutators, characters, meta-progression: parked as questions, see #20.

## 7. Not built from the doc (ideas parked)
Jump, minion and chain-ball characters; Showtime/Nostalgia filters; more body types (Spectre, Balloon, Snake…); boss enemies; time-based spawning; a level exit win mode; mutator disable toggles. Open an issue to pull any of these in.
