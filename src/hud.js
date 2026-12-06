/**
 * Synchronizes gameplay state with DOM HUD elements.
 */
export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export class HudController {
  constructor() {
    this.elLevel = document.getElementById("hud-level");
    this.elLevelTitle = document.getElementById("hud-level-title");
    this.elScore = document.getElementById("hud-score");
    this.elCrystals = document.getElementById("hud-crystals");
    this.elTimer = document.getElementById("hud-timer");
    this.elLives = document.getElementById("hud-lives");
    this.elIceFill = document.getElementById("hud-ice-fill");
    this.elIceStatus = document.getElementById("hud-ice-status");
    this.elCheckpointToast = document.getElementById("hud-checkpoint-toast");
    this.elBossHud = document.getElementById("boss-hud");
    this.elBossPhase = document.getElementById("boss-phase");
    this.elBossFill = document.getElementById("boss-bar-fill");
    this.toastTimer = 0;
  }

  showCheckpointToast() {
    this.toastTimer = 2.0;
    if (this.elCheckpointToast) {
      this.elCheckpointToast.classList.remove("hidden");
    }
  }

  update(state, dt) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0 && this.elCheckpointToast) {
        this.elCheckpointToast.classList.add("hidden");
      }
    }

    if (this.elLevel) this.elLevel.textContent = `${state.levelIndex + 1} / 6`;
    if (this.elLevelTitle) this.elLevelTitle.textContent = state.level.name;
    if (this.elScore) this.elScore.textContent = String(state.score);
    if (this.elCrystals) {
      this.elCrystals.textContent = `${state.collectedCrystals} / ${state.totalCrystals}`;
    }
    if (this.elTimer) this.elTimer.textContent = formatTime(state.elapsedTime);
    if (this.elLives) {
      const hearts = Array.from({ length: Math.max(0, state.lives) }, () => "❄").join(" ");
      this.elLives.textContent = hearts || "—";
    }

    if (this.elIceFill) {
      const pct = Math.max(0, Math.min(100, (state.ice.energy / state.ice.maxEnergy) * 100));
      this.elIceFill.style.width = `${pct.toFixed(1)}%`;
      if (state.ice.insufficientTimer > 0) {
        this.elIceFill.style.background = "linear-gradient(90deg, #f43f5e, #fb7185)";
      } else {
        this.elIceFill.style.background = "linear-gradient(90deg, #38bdf8, #22d3ee, #c084fc)";
      }
    }

    if (this.elIceStatus) {
      const summary = state.ice.getActiveIceSummary();
      if (state.ice.insufficientTimer > 0) {
        this.elIceStatus.textContent = "LOW ENERGY!";
        this.elIceStatus.style.color = "#fda4af";
      } else if (summary.activeCount > 0) {
        this.elIceStatus.textContent = `ICE ${summary.minSeconds.toFixed(1)}s`;
        this.elIceStatus.style.color = summary.minRatio <= 0.35 ? "#fda4af" : "#67e8f9";
      } else {
        this.elIceStatus.textContent = "READY [F]";
        this.elIceStatus.style.color = "#a5f3fc";
      }
    }

    if (this.elBossHud) {
      if (state.boss && state.boss.state !== "defeated") {
        this.elBossHud.classList.remove("hidden");
        const pct = Math.max(0, (state.boss.hp / state.boss.maxHp) * 100);
        if (this.elBossFill) this.elBossFill.style.width = `${pct}%`;
        if (this.elBossPhase) {
          const roman = ["I", "II", "III"][state.boss.phase - 1] || "III";
          this.elBossPhase.textContent = `PHASE ${roman}`;
        }
      } else {
        this.elBossHud.classList.add("hidden");
      }
    }
  }
}
