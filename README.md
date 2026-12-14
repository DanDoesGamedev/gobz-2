# Gobz 2

Endless Pac-Man roguelike in the browser. Eat pips, dash through enemies, pick perks, go deeper.

**Play:** https://dandoesgamedev.github.io/gobz-2/

The 2024 itch.io jam game is [Gobz 1](https://dandoesathing.itch.io/gobz-ogam).

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Move | Arrows / WASD | Hold and drag |
| Shoot | Space / J | Shoot button |
| Dash | Shift / K | Dash button |

## Features

- **Dash**: 3 straight tiles builds a dash that smashes enemies
- **Endless maze**: generated from 7×7 chunks, repeatable with `?seed=`
- **Biomes**: Mossy Caves, Crypt, Magma Halls, Frost Warrens
- **Perks**: pick 1 of 3 each level, with synergies and rerolls
- **Library**: enemy, body, mutator and perk cards, unlocked as you meet them
- **Goblins**: Standard Sammy, Dasher (depth 3), Eyesac (depth 5), Boomer (60 kills)

## Project

| Path | What |
|---|---|
| `index.html`, `game.js`, `js/` | Page and game logic (vanilla JS, canvas, WebAudio) |
| `data/*.json` | Content (rooms, biomes, enemies, perks, characters) and `tunables.json` feel constants |
| `specs/design.md` | Design plan |
| `specs/decisions.md` | Append-only decisions log |
| `ddgd.json` | Hub card for [dandoesgamedev.github.io](https://dandoesgamedev.github.io/) |
| `scripts/` | `validate-manifest.mjs`, `test-world.mjs` |

No build step. Run locally with any static server, e.g. `npx serve`.

## Checks

```
node scripts/validate-manifest.mjs
node scripts/test-world.mjs
```

Hub screenshots come from the `shots` block in `ddgd.json`.
