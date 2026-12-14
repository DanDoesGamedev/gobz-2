# Gobz — Design

> **One line:** an endless, procedurally generated Pac-Man roguelike: eat pips to level up, dash (3 straight tiles) to outrun and smash enemies, pick perks, go deeper through biomes.

| Status | Size | Players | Stack | Based on |
|---|---|---|---|---|
| live 1.1 | weekend + rebuild | solo | Vanilla JS + canvas + WebAudio | Pac-Man; old `gobz`, `gobz_2024`, Gobz OGAM; Drive "Gobz (Puckmazer) Design Document" |

**Kill if:** the dash isn't satisfying with no perks.

## 1. Core loop
Move through the endless maze → eat pips (XP) → level up → pick 1 of 3 perks (reroll available) → go deeper (new biome, harder enemies) → die → score, best, seed.

- **Hook:** 3 straight tiles = dash (speed ×1.7). Straight tiles build momentum; turns cost some, reversing or stopping resets it. Dashing through an enemy destroys it for free.
- **Fail state:** lose all hearts. **No win state yet** (endless): see question #16.

## 2. World
- Chunks of 7×7 tiles; each is a 5×5 room template (`data/rooms.json`, rotated/mirrored) inside a wall ring with a door in the middle of each edge.
- Every chunk is connected to the origin chunk by a spanning rule (each chunk always opens toward the origin); other edges open by `loopChance`.
- Biome = `ring / biomeSpan` (ring = Chebyshev chunk distance from the start): Mossy Caves → Crypt → Magma Halls → Frost Warrens, repeating.
- Deterministic from `?seed=`. Chunks load around the player and unload beyond `keepRadius`.
- `node scripts/test-world.mjs` checks every floor tile is reachable for several seeds.

## 3. Content as data
| File | One row is | Key fields |
|---|---|---|
| `data/rooms.json` | a room template | `rows` (5×5, `#` wall), `weight` |
| `data/biomes.json` | a biome | colours, `enemies` (ids), `music` (bpm, root, scale, wave, prog) |
| `data/enemies.json` | an enemy | `behaviour` (wander/chase/ambush/lurk), `speed`, `sight`, `ahead`, `color` |
| `data/perks.json` | a perk | `mods` (stat → add/mul): playerSpeed, dashAfter, dashMult, magnet, xpMul, maxHp, invuln |
| `data/tunables.json` | feel constants | speeds, XP curve, hearts, spawn density, camera |

## 4. Rules
- Pip = 10 score and 1 XP. Level n needs `10 + 6(n-1)` XP. Rerolls: 3, +1 per 100 pips.
- Enemy contact (not dashing): costs a heart (1.2s invulnerability after), enemy survives. Dashing into an enemy damages it (dashDamage vs hp 1–4) and costs nothing. Weapons and powerups come next.
- Enemies spawn when their chunk generates; count and speed rise with ring.

## 5. Screens
Title → Play ⇄ Perk pick → Game over → Play.

## 6. Prior art and sources
- `gobz` (Godot 3): the dash rule, pips. `gobz_2024` (Godot 4): 7×7 room chunks with biomes, drifting collectables. Gobz OGAM (itch).
- Drive design doc (2022, notes 2024): pickups, enemy body types, mutators, characters, meta-progression: parked as questions, see #20.

## 7. Open questions
Tracked as issues labelled `question`: #16 end condition, #17 contact rules, #18 dash rule, #19 enemy spawning and tick movement, #20 which doc systems next.
