import { LevelManager, LEVEL_CATALOG } from "./levelManager.js";
import { FrostboundGame } from "./game.js";
import { formatTime } from "./hud.js";
import { level1 } from "./levels/level1.js";
import { level2 } from "./levels/level2.js";
import { level3 } from "./levels/level3.js";
import { level4 } from "./levels/level4.js";
import { level5 } from "./levels/level5.js";
import { level6 } from "./levels/level6.js";

/**
 * Application bootstrap: binds menus, level selection, settings, overlays,
 * and initializes the FrostboundGame engine.
 */
function initApp() {
  const levelManager = new LevelManager();
  levelManager.registerLevel(1, level1);
  levelManager.registerLevel(2, level2);
  levelManager.registerLevel(3, level3);
  levelManager.registerLevel(4, level4);
  levelManager.registerLevel(5, level5);
  levelManager.registerLevel(6, level6);

  const screens = {
    menu: document.getElementById("screen-menu"),
    levels: document.getElementById("screen-levels"),
    howto: document.getElementById("screen-howto"),
    settings: document.getElementById("screen-settings"),
    game: document.getElementById("screen-game"),
  };

  const overlays = {
    pause: document.getElementById("overlay-pause"),
    complete: document.getElementById("overlay-complete"),
    gameover: document.getElementById("overlay-gameover"),
    victory: document.getElementById("overlay-victory"),
  };

  function hideOverlays() {
    Object.values(overlays).forEach((el) => el?.classList.add("hidden"));
  }

  function showScreen(key) {
    hideOverlays();
    Object.entries(screens).forEach(([k, el]) => {
      if (!el) return;
      el.classList.toggle("active", k === key);
    });
    if (key === "menu") {
      refreshMenuSummary();
    } else if (key === "levels") {
      renderLevelCards();
    }
  }

  const canvas = document.getElementById("game-canvas");
  const game = new FrostboundGame(canvas, levelManager, {
    onHideOverlays: () => hideOverlays(),
    onPauseChange: (paused) => {
      overlays.pause?.classList.toggle("hidden", !paused);
    },
    onLevelComplete: (info) => {
      document.getElementById("complete-title").textContent = info.levelName;
      document.getElementById("complete-score").textContent = String(info.score);
      document.getElementById("complete-time").textContent = formatTime(info.time);
      document.getElementById("complete-crystals").textContent = `${info.collected} / ${info.total}`;
      const nextBtn = document.getElementById("btn-complete-next");
      nextBtn.style.display = info.hasNext ? "inline-flex" : "none";
      overlays.complete?.classList.remove("hidden");
    },
    onGameOver: () => {
      overlays.gameover?.classList.remove("hidden");
    },
    onVictory: (info) => {
      document.getElementById("victory-score").textContent = String(info.score);
      document.getElementById("victory-time").textContent = formatTime(info.time);
      overlays.victory?.classList.remove("hidden");
    },
  });

  function launchLevel(levelId, resetCampaign = false) {
    if (!levelManager.isImplemented(levelId)) return;
    showScreen("game");
    game.loadLevel(levelId, resetCampaign);
    game.startLoop();
  }

  function refreshMenuSummary() {
    const completed = levelManager.getCompletedCount();
    const totalBest = levelManager.getTotalBestScore();
    const summaryEl = document.getElementById("menu-progress-summary");
    const bestEl = document.getElementById("menu-best-score");
    const playLabel = document.getElementById("btn-play-label");

    if (summaryEl) summaryEl.textContent = `Progress: ${completed} / 6 Realms Cleared`;
    if (bestEl) bestEl.textContent = `Total Best Score: ${totalBest}`;
    const targetLevel = Math.min(
      6,
      levelManager.save.unlockedLevel
    );
    const playable = levelManager.isImplemented(targetLevel) ? targetLevel : 1;
    if (playLabel) {
      playLabel.textContent = playable > 1 ? `Continue (Realm ${playable})` : "Play Realm 1";
    }
  }

  function renderLevelCards() {
    const grid = document.getElementById("level-grid");
    if (!grid) return;
    grid.innerHTML = "";

    for (const meta of LEVEL_CATALOG) {
      const implemented = levelManager.isImplemented(meta.id);
      const unlocked = levelManager.isUnlocked(meta.id);
      const completed = levelManager.isCompleted(meta.id);
      const best = levelManager.save.bestScores[meta.id];
      const bestTime = levelManager.save.bestTimes[meta.id];
      const bestCrystals = levelManager.save.bestCrystals?.[meta.id];

      const card = document.createElement("button");
      card.type = "button";
      card.className = `level-card ${unlocked ? "" : "locked"}`;
      card.disabled = !unlocked;

      const statusText = !implemented
        ? "Coming Next"
        : !unlocked
        ? "🔒 Locked"
        : completed
        ? `✦ Cleared • Best ${best ?? 0}`
        : "▶ Unlocked";

      const extraStat =
        completed && bestTime != null
          ? `<span>⏱ ${formatTime(bestTime)} • 💎 ${bestCrystals?.collected ?? 0}/${bestCrystals?.total ?? 0}</span>`
          : "";

      card.innerHTML = `
        <div class="level-card-top">
          <span>Realm ${meta.id}</span>
          <span class="difficulty-badge ${meta.diffClass}">${meta.difficulty}</span>
        </div>
        <h3>${meta.shortName}</h3>
        <p>${meta.description}</p>
        <div class="level-card-footer">
          <span>${statusText}</span>
          ${extraStat}
        </div>
      `;

      if (unlocked) {
        card.addEventListener("click", () => launchLevel(meta.id, meta.id === 1));
      }
      grid.appendChild(card);
    }
  }

  // Menu Navigation Buttons
  document.getElementById("btn-play")?.addEventListener("click", () => {
    const target = levelManager.isImplemented(levelManager.save.unlockedLevel)
      ? levelManager.save.unlockedLevel
      : 1;
    launchLevel(target, target === 1);
  });
  document.getElementById("btn-levels")?.addEventListener("click", () => showScreen("levels"));
  document.getElementById("btn-howto")?.addEventListener("click", () => showScreen("howto"));
  document.getElementById("btn-settings")?.addEventListener("click", () => showScreen("settings"));

  document.getElementById("btn-levels-back")?.addEventListener("click", () => showScreen("menu"));
  document.getElementById("btn-howto-back")?.addEventListener("click", () => showScreen("menu"));
  document.getElementById("btn-settings-back")?.addEventListener("click", () => showScreen("menu"));

  // HUD & Overlay Buttons (blur after click so Space key always jumps cleanly)
  document.getElementById("btn-hud-pause")?.addEventListener("click", (e) => {
    e.currentTarget.blur();
    game.togglePause();
  });
  document.getElementById("btn-hud-restart")?.addEventListener("click", (e) => {
    e.currentTarget.blur();
    game.restartLevel();
  });

  document.getElementById("btn-pause-resume")?.addEventListener("click", () => game.togglePause());
  document.getElementById("btn-pause-restart")?.addEventListener("click", () => game.restartLevel());
  document.getElementById("btn-pause-menu")?.addEventListener("click", () => {
    game.setStateMenu();
    showScreen("menu");
  });

  document.getElementById("btn-complete-next")?.addEventListener("click", () => {
    const nextId = game.currentLevelId + 1;
    if (levelManager.isImplemented(nextId)) {
      launchLevel(nextId, false);
    }
  });
  document.getElementById("btn-complete-replay")?.addEventListener("click", () => game.restartLevel());
  document.getElementById("btn-complete-menu")?.addEventListener("click", () => {
    game.setStateMenu();
    showScreen("menu");
  });

  document.getElementById("btn-gameover-restart")?.addEventListener("click", () => game.restartLevel());
  document.getElementById("btn-gameover-menu")?.addEventListener("click", () => {
    game.setStateMenu();
    showScreen("menu");
  });

  document.getElementById("btn-victory-again")?.addEventListener("click", () => launchLevel(1, true));
  document.getElementById("btn-victory-menu")?.addEventListener("click", () => {
    game.setStateMenu();
    showScreen("menu");
  });

  // Settings Controls
  const optAudio = document.getElementById("opt-audio");
  const optVolume = document.getElementById("opt-volume");
  const optParticles = document.getElementById("opt-particles");
  const optShake = document.getElementById("opt-shake");

  const s = levelManager.save.settings;
  if (optAudio) optAudio.checked = Boolean(s.audio);
  if (optVolume) optVolume.value = String(s.volume ?? 65);
  if (optParticles) optParticles.checked = Boolean(s.particles);
  if (optShake) optShake.checked = Boolean(s.shake);

  optAudio?.addEventListener("change", () => {
    levelManager.updateSetting("audio", optAudio.checked);
    game.applySettings(levelManager.save.settings);
  });
  optVolume?.addEventListener("input", () => {
    levelManager.updateSetting("volume", Number(optVolume.value));
    game.applySettings(levelManager.save.settings);
  });
  optParticles?.addEventListener("change", () => {
    levelManager.updateSetting("particles", optParticles.checked);
    game.applySettings(levelManager.save.settings);
  });
  optShake?.addEventListener("change", () => {
    levelManager.updateSetting("shake", optShake.checked);
    game.applySettings(levelManager.save.settings);
  });

  document.getElementById("btn-reset-progress")?.addEventListener("click", () => {
    levelManager.resetProgress();
    refreshMenuSummary();
    renderLevelCards();
  });

  // Animated Menu Background Snowfall
  startMenuBackground();
  refreshMenuSummary();

  // Expose controlled diagnostic hook for automated testing
  window.__FROSTBOUND__ = { game, levelManager, launchLevel, showScreen };
}

function startMenuBackground() {
  const bgCanvas = document.getElementById("menu-bg-canvas");
  if (!bgCanvas) return;
  const ctx = bgCanvas.getContext("2d");
  const flakes = Array.from({ length: 85 }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    r: 1 + Math.random() * 2.5,
    vy: 20 + Math.random() * 40,
    vx: -12 - Math.random() * 18,
    alpha: 0.25 + Math.random() * 0.5,
  }));

  function resize() {
    bgCanvas.width = window.innerWidth;
    bgCanvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);

  function loop() {
    const gameActive = document.getElementById("screen-game")?.classList.contains("active");
    if (!gameActive) {
      ctx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
      ctx.fillStyle = "#e0f2fe";
      for (const f of flakes) {
        f.x += f.vx * 0.016;
        f.y += f.vy * 0.016;
        if (f.y > bgCanvas.height) {
          f.y = -4;
          f.x = Math.random() * bgCanvas.width;
        }
        if (f.x < 0) f.x = bgCanvas.width;
        ctx.globalAlpha = f.alpha;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

window.addEventListener("DOMContentLoaded", initApp);
