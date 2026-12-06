# FROSTBOUND – The Frozen Kingdom

A polished, atmospheric 2D Ice Runner platformer built with HTML5 Canvas, vanilla ES6+ JavaScript, CSS3, and procedural Web Audio. Channel frost magic to temporarily crystallize dangerous water surfaces and cascading waterfalls into solid ice bridges—cross the abyss before they crack and melt, evade frost sentinels, and defeat the **Eternal Frost Guardian**.

---

## Game Features

- **Core Frost-Freezing Mechanic**: Press `F` near water basins or waterfalls to freeze temporary solid ice bridges and climbable ice shelves.
- **Ice Melting Lifecycle**: Frozen platforms glow bright cyan, display an in-world duration gauge, crack dynamically at `<35%` remaining duration, and shatter back into water when time expires.
- **Ice Energy System**: Manage your regenerating Ice Energy meter—freezing fails with visual & audio feedback when energy is depleted.
- **Six Distinct Frozen Realms**: Escalating difficulty from an easy single-screen forest tutorial to a multi-stage castle final boss puzzle.
- **Procedural Frozen Fantasy Art & Audio**: Multi-layer parallax mountains, animated aurora ribbons, dynamic snowfall, glowing portals, flowing player cloak/staff animations, and Web Audio API icy sound effects—with zero external copyrighted assets.
- **Full UI & Persistence**: Main Menu, Level Selection with unlock/best-score/best-time cards, How to Play, Settings, Pause, Level Complete, Game Over, and Final Victory screens saved via `localStorage`.

---

## Technologies Used

- **HTML5 Canvas** (2D rendering context & `requestAnimationFrame` game loop)
- **JavaScript (ES6 Modules)** (modular game engine, physics, collision, AI, Web Audio)
- **HTML5 & CSS3** (glassmorphism frozen fantasy UI, responsive viewport)
- **Node.js** (automated physics and level verification test suite)

---

## Installation & How to Run

### Prerequisites
- A modern web browser (Edge, Chrome, Firefox, or Safari)
- Any static HTTP server (required for ES6 `<script type="module">` loading)

### Run in VS Code (Recommended)
1. Open the `Ice-Runner` folder in **Visual Studio Code**.
2. Open the VS Code integrated terminal (`Ctrl + \``) and run:
   ```bash
   npx serve .
   ```
   *(Or using Python: `python -m http.server 8080`, or the VS Code **Live Server** extension by clicking **Go Live** on `index.html`.)*
3. Open the printed local URL (e.g., `http://localhost:3000` or `http://localhost:8080`) in your browser.

### Run Automated Verification Tests
```bash
node tests/verify_levels.mjs
```

---

## Controls

| Key | Action |
| --- | --- |
| `A` / `Left Arrow` | Move Left |
| `D` / `Right Arrow` | Move Right |
| `Space` / `W` / `Up Arrow` | Jump |
| `F` | Freeze Nearby Water / Waterfall |
| `R` | Restart Current Level |
| `ESC` | Pause / Resume Game |

---

## The Six Frozen Realms

1. **Level 1 – Frozen Beginnings (Easy)**
   A peaceful frozen forest single-screen training level with on-screen control prompts introducing movement, jumping, water freezing, and the exit portal.
2. **Level 2 – Crystal Caves (Medium)**
   A glowing underground cavern featuring moving crystal blockers, narrow platforms, multiple water pools, limited ice duration, and a mid-cavern checkpoint.
3. **Level 3 – The Frozen River (Medium-Hard)**
   Snow-covered mountain rapids combining multi-section river crossings, drifting ice rafts, falling icicles, and hidden bonus crystals on upper shelves.
4. **Level 4 – Shadow Ice Fortress (Hard)**
   A dark frozen stronghold guarded by patrolling Frost Sentinels, swooping Ice Bats, crumbling disappearing ice bridges, timed arcane gates, and checkpoints.
5. **Level 5 – The Aurora Peak (Very Hard)**
   A high-altitude mountain climb under shimmering aurora skies featuring freezeable waterfalls, falling ice blocks, fast moving sky platforms, short ice durations, and hidden gems.
6. **Level 6 – The Eternal Frost (Extreme / Final Boss)**
   The Frozen Kingdom's castle. Traverse the moat gauntlet and frozen spire to reach the Throne Room and defeat the **Eternal Frost Guardian** in a 3-phase frost-conduit puzzle before entering the final portal.

---

## Core Freezing Mechanic

1. Approach an unfrozen water surface or waterfall until the glowing **`[F] FREEZE`** indicator appears.
2. Press **`F`** to spend Ice Energy and crystallize the water into solid ice.
3. Cross quickly—track both the **HUD Ice Energy Meter** and the **in-world duration bar** above each frozen bridge.
4. When cracks appear and shards fall, the ice is about to shatter back into deadly water!

---

## Screenshots

> Add gameplay screenshots to `assets/images/` after running locally:
> - Main Menu & Frozen Aurora Backdrop
> - Level 1 – Frozen Beginnings Tutorial
> - Level 5 – Freezing Cascading Waterfalls
> - Level 6 – Eternal Frost Guardian Boss Arena

---

## Project Structure

```text
Ice-Runner/
├── index.html
├── style.css
├── README.md
├── docs/
│   └── ARCHITECTURE.md
├── tests/
│   └── verify_levels.mjs
├── assets/
│   ├── images/
│   ├── backgrounds/
│   ├── sprites/
│   └── audio/
└── src/
    ├── main.js
    ├── game.js
    ├── player.js
    ├── physics.js
    ├── collision.js
    ├── input.js
    ├── iceMechanic.js
    ├── enemies.js
    ├── particles.js
    ├── renderer.js
    ├── audio.js
    ├── hud.js
    ├── levelManager.js
    └── levels/
        ├── level1.js
        ├── level2.js
        ├── level3.js
        ├── level4.js
        ├── level5.js
        └── level6.js
```

---

## GitHub Repository

- **Repository**: [https://github.com/monikaskyflyacin-create/Ice-Runner.git](https://github.com/monikaskyflyacin-create/Ice-Runner.git)
- **Branch**: `main`
