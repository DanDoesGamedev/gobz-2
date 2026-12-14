# Decisions (append-only)

Newest at the bottom. Never edit an old entry; add a new one that supersedes it.

| Date | Decision | Why | Supersedes |
|---|---|---|---|
| 2026-12-14 | Canvas 2D, static; not Godot web export | Matches repo rules, no build step, instant load | |
| 2026-12-14 | Dash = 3 straight tiles, ×1.6 speed, reset on turn/stop/reverse | Carried over from old `gobz` (3 cells, 500→800) | |
| 2026-12-14 | Controls: arrows/WASD + touch swipe (re-anchored per swipe). No on-screen d-pad | Simplest; tested at 390×844 touch | |
| 2026-12-14 | Set live, v1.0: MVP (#2–#4) complete and tested at desktop + 390×844 touch. Kill-test (is the dash satisfying?) still needs a human playtest | User asked for live/1.0 once ready | |
| 2026-12-14 | playerSpeed 6.5→9, dashMult 1.6→1.7, ghostSpeed 5.6→7.2 | Playtest feedback: "too slow". Camera lead moves to the scrolling-world issue (#11) | |
| 2026-12-14 | Endless world from 7×7 chunks: 5×5 room templates (rotate/mirror), door mid-edge, spanning-tree-to-origin rule keeps it connected, extra loop doors by chance; biome = ring/3 mod 4. Fixed maze and ghosts removed; enemies return in #13 | Playtest feedback + original design doc (Drive: Gobz Puckmazer) asked for infinite generated levels with biomes | 2026-12-14 "One maze" scope in epic |
| 2026-12-14 | Pips are XP (need = 10 + 6/level); each level-up pauses for pick 1 of 3 perks, with 3 rerolls (+1 per 100 pips). Perk-per-maze removed | Playtest feedback + design doc progression section | 2026-12-14 perks per maze |
| 2026-12-14 | Enemies from data/enemies.json placed per chunk by biome list; density and speed rise with ring. 3 hearts, 1.2s invulnerability. Walking into an enemy destroys it and costs a heart; dashing into it destroys it free (+score, +XP). Provisional, see questions #16–#20 | Design doc (eat enemies, lose a heart) plus dash-feel goal | 2026-12-14 ghosts |
| 2026-12-14 | Audio is WebAudio-synthesised (no files). Music per biome (bpm, root, scale, wave, chord progression in biomes.json), mute toggle remembered in localStorage, audio starts on the Play click | Playtest feedback: no sound/music; design doc wants trance-style looping music | |
| 2026-12-14 | v1.1 live: rebuilt as endless procedural roguelike after playtest feedback. design.md rewritten | User feedback: too slow, no levelling/sound/generation/enemies | 2026-12-14 "Set live, v1.0" scope |
| 2026-12-14 | Dash momentum (your answer B on #18): straight tiles build it, a 90° turn costs dashTurnLoss (2, so net −1 tile after the new tile), reversing/stopping resets; Smooth Turns perk | Answer to question #18 | 2026-12-14 dash rule (resets on any turn) |
| 2026-12-14 | Contact (your answer on #17): without a weapon or powerup you avoid enemies: contact costs a heart and the enemy survives. Dashing into an enemy is the attack (dashDamage 1, enemies have hp 1–4) and costs you nothing. Heavy Dash perk | Answer to question #17 | 2026-12-14 provisional contact rule |
| 2026-12-14 | Library: enemy entries unlock after 1s on screen, saved in localStorage (gobz:seen), toast on discovery; each enemy row has hp and desc in data | Your answer on #17 | |
| 2026-12-14 | Pickups (design doc numbers): heart every 50 pips (heals 1, capped at max), powerup every 75 (5s: contact eats enemies, enemies within 12 tiles flee). Spawn in a nearby off-screen chunk, edge arrow shows direction | Your "all" answer on #20 | |
| 2026-12-14 | Enemy bodies (independent of AI): Spiky (thorns, tougher, slower), Charger (fast on straights, slow on turns), Blinker (teleports every 8s), Splitter (two mini slimes on death). Chance rises 6%/ring up to 55%. Shown in the library | Design doc body types | |
| 2026-12-14 | Weapon perks (Nova Drift-style gear): Pip Shot (autofire, ammo = pips eaten, max 20), Mines (drop every 15 pips), Shockwave (blast when a dash ends), Lance (+0.5 tile dash reach). Stackable | Design doc weapon-style perks | |
| 2026-12-14 | Characters from data/characters.json with starting perks; Dasher unlocks at depth 3, Eyesac at depth 5, Boomer at 60 total kills. Run results saved in localStorage (gobz:meta). Jumpy/Snek/Chainbob from the doc not built (need jump, minions, chain ball) | Design doc characters | |
| 2026-12-14 | Mutators (25% chance on entering each new biome): Hyper, Lights Out, Madworld, Musical Statues. Banner toast and library entry. Doc mutators needing new systems (Showtime filters, Bomberman walls, etc.) not built; no per-mutator disable toggle yet | Design doc level mutators | |
| 2026-12-14 | Traps: spikes (telegraph yellow 0.5s then red, 1 damage; powerup protects) and goo (slows 45%) placed per biome list in biomes.json, 25% base chance per chunk rising with depth | Design doc "environments have traps" | |
| 2026-12-14 | Meta-progression shown on the title: best depth, total kills, runs, library completion; unlocks (characters) persist in localStorage | Design doc meta-progression | |
| 2026-12-14 | Glow: cached radial halo sprites (additive) on pips, player, enemies, pickups and shots; brighter wall edges. Music layers by depth (pad at depth 1, open hats at 2, sparkle arp at 3) and a kick-ducked mix. 61 fps in headless at 390×844 and 1280×720 | Nova Drift / BeatBlast style refs in the design doc | |
| 2026-12-14 | v1.2 live: your answers (#16–#20) built as #27–#37: dash momentum, contact rules, library, pickups, bodies, weapon perks, characters, mutators, traps, meta, glow and music layers | You said "all" on #20 | |
