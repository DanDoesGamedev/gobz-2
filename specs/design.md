# Gobz — Design

> **One line:** a Pac-Man roguelike where running three tiles straight triggers a dash, and each cleared maze offers a perk.

| Status | Size | Players | Stack | Based on |
|---|---|---|---|---|
| live 1.0 | weekend | solo | Vanilla JS + canvas | Pac-Man; old `gobz`, `gobz_2024`, Gobz OGAM |

**Kill if:** the dash isn't satisfying with no perks.

## 1. Core loop
Eat every pip → clear maze → pick a perk → next maze (ghosts faster) → until out of lives.

- **Hook:** 3 straight tiles = dash (speed ×1.6). Any turn, stop or reverse resets it. Dashing is how you outrun a chaser; turning at a junction costs it.
- **Fail state:** lose all lives to ghost contact.
- **Win state:** none; score chase (best score saved).

## 2. Rules
- Grid maze, tile-to-tile movement, turns buffered until the next junction; reversing is instant.
- Ghosts never reverse unless at a dead end. Behaviours: **chase** (target player tile), **ambush** (target N tiles ahead of player), **wander** (random at junctions).

## 3. Content as data
| File | One row is | Key fields |
|---|---|---|
| `data/levels.json` | a maze | `id`, `rows` (`#` wall, `.` pip, `P` start, `G` ghost start) |
| `data/ghosts.json` | a ghost | `behaviour`, `color`, `speedMult`, `ahead` |
| `data/perks.json` | a perk | `id`, `name`, `text`, `mods` |

Tunables (`data/tunables.json`): `playerSpeed` 6.5 tiles/s, `dashAfter` 3, `dashMult` 1.6, `ghostSpeed` 5.6, `swipePx` 24.

## 4. Screens
Title → Play → (Perk pick) → Game over → Title.

## 5. MVP
See epic #1: #2 maze/ghosts/dash, #3 score/lives, #4 perks, #5 hub card.

## 6. Prior art (reviewed)
- `gobz` (Godot 3): `MINIMUM_DASH_DISTANCE = 3`, walk 500 / run 800 (×1.6), pips. **Kept** the rule and ratio.
- `gobz_2024` / Gobz OGAM (Godot 4): collect-all goal, drifting collectables, time boosts, procedural rooms. **Dropped** world generation.

## 7. Open questions
- [ ] Is one maze enough variety? → playtest
- [ ] Power-pellet style ghost-eating? → after MVP, as a perk
