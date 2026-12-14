# Decisions (append-only)

Newest at the bottom. Never edit an old entry; add a new one that supersedes it.

| Date | Decision | Why | Supersedes |
|---|---|---|---|
| 2026-12-14 | Canvas 2D, static; not Godot web export | Matches repo rules, no build step, instant load | |
| 2026-12-14 | Dash = 3 straight tiles, ×1.6 speed, reset on turn/stop/reverse | Carried over from old `gobz` (3 cells, 500→800) | |
| 2026-12-14 | Controls: arrows/WASD + touch swipe (re-anchored per swipe). No on-screen d-pad | Simplest; tested at 390×844 touch | |
| 2026-12-14 | Set live, v1.0: MVP (#2–#4) complete and tested at desktop + 390×844 touch. Kill-test (is the dash satisfying?) still needs a human playtest | User asked for live/1.0 once ready | |
| 2026-12-14 | playerSpeed 6.5→9, dashMult 1.6→1.7, ghostSpeed 5.6→7.2 | Playtest feedback: "too slow". Camera lead moves to the scrolling-world issue (#11) | |
