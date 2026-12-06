# Frostbound – The Frozen Kingdom: Architecture

## Overview
Frostbound is a modular HTML5 Canvas 2D platformer written in vanilla ES6+ JavaScript with zero external runtime dependencies.

## Module Responsibilities
- `src/main.js`: Bootstraps the application, binds UI screens (Main Menu, Level Select, How to Play, Settings, Pause, Level Complete, Game Over, Final Victory), and connects `localStorage` persistence.
- `src/game.js`: Fixed-timestep / clamped-dt `requestAnimationFrame` loop, camera tracking, level lifecycle, boss & victory sequence orchestration.
- `src/physics.js`: Shared physics constants and movement integration helpers.
- `src/input.js`: Keyboard state tracker (`ArrowLeft`/`A`, `ArrowRight`/`D`, `Space`/`W`/`ArrowUp`, `F`, `R`, `Escape`) with edge-triggered action queries.
- `src/player.js`: Player state machine (idle, run, jump, fall, cast, hurt, victory), procedural sprite animation, lives, and checkpoint respawn.
- `src/collision.js`: AABB collision resolution against static terrain, moving platforms, frozen ice blocks, hazards, crystals, checkpoints, and portals.
- `src/iceMechanic.js`: Water surface & waterfall freeze targeting, ice energy regeneration, temporary frozen platform lifecycle (freezing -> solid -> cracking -> melted).
- `src/enemies.js`: Patrol enemies, crystal blockers, falling icicles/ice blocks, timed frost gates, and the multi-phase Eternal Frost Guardian boss.
- `src/particles.js`: Weather snowfall, freeze/shatter bursts, water ripples, aurora motes, and portal particle systems.
- `src/renderer.js`: Procedural frozen-kingdom background layers, platforms, glowing crystals, waterfalls, portals, and entity rendering.
- `src/audio.js`: Procedural Web Audio API sound effects and ambient icy soundscape with mute/volume controls.
- `src/hud.js`: Live HUD synchronization (score, timer, lives, ice energy meter, active ice timers, boss health).
- `src/levelManager.js`: Level definitions registry, unlock state, best scores, and `localStorage` save data.
- `src/levels/level1.js` .. `level6.js`: Independent level data modules with themed palettes, geometry, water zones, hazards, collectibles, and objectives.
