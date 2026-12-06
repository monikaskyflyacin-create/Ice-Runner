import { PHYSICS, clamp } from "./physics.js";
import { InputManager } from "./input.js";
import { Player } from "./player.js";
import { resolvePlayerCollisions, checkUnfrozenWaterCollision } from "./collision.js";
import { IceMechanic } from "./iceMechanic.js";
import { WorldEntities } from "./enemies.js";
import { ParticleSystem } from "./particles.js";
import { GameRenderer } from "./renderer.js";
import { AudioEngine } from "./audio.js";
import { HudController } from "./hud.js";

/**
 * Core game engine managing the requestAnimationFrame loop, camera,
 * state transitions, and level lifecycle.
 */
export class FrostboundGame {
  constructor(canvas, levelManager, callbacks = {}) {
    this.canvas = canvas;
    this.levelManager = levelManager;
    this.callbacks = callbacks;

    this.input = new InputManager();
    this.player = new Player();
    this.ice = new IceMechanic();
    this.world = new WorldEntities();
    this.particles = new ParticleSystem();
    this.renderer = new GameRenderer(canvas);
    this.audio = new AudioEngine();
    this.hud = new HudController();

    this.state = "menu"; // menu | playing | paused | complete | gameover | victory
    this.currentLevelId = 1;
    this.currentLevel = null;
    this.score = 0;
    this.elapsedTime = 0;
    this.cameraX = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.shakeEnabled = true;

    this.rafId = null;
    this.lastTime = 0;
    this.totalCampaignScore = 0;
    this.totalCampaignTime = 0;

    this.applySettings(this.levelManager.save.settings);
  }

  applySettings(settings) {
    this.audio.setEnabled(settings.audio);
    this.audio.setVolume((settings.volume ?? 65) / 100);
    this.particles.setHeavySnow(Boolean(settings.particles));
    this.shakeEnabled = Boolean(settings.shake);
  }

  startLoop() {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(PHYSICS.MAX_DT, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.step(dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  loadLevel(levelId, resetCampaignTotals = false) {
    const level = this.levelManager.getLevel(levelId);
    if (!level) return false;

    if (resetCampaignTotals) {
      this.totalCampaignScore = 0;
      this.totalCampaignTime = 0;
    }

    this.currentLevelId = levelId;
    this.currentLevel = level;
    this.score = 0;
    this.elapsedTime = 0;
    this.cameraX = 0;
    this.shakeTimer = 0;

    this.player.spawnX = level.spawn.x;
    this.player.spawnY = level.spawn.y;
    this.player.resetToSpawn(true);

    this.ice.loadZones(level.waterZones, level.defaultIceDuration ?? 4.5);
    this.world.loadFromLevel(level);
    this.particles.clearWorldParticles();
    this.input.reset();
    this.state = "playing";

    this.hud.update(this.getHudSnapshot(), 0);
    return true;
  }

  restartLevel() {
    if (!this.currentLevel) return;
    this.loadLevel(this.currentLevelId, false);
    this.callbacks.onHideOverlays?.();
  }

  togglePause() {
    if (this.state === "playing") {
      this.state = "paused";
      this.callbacks.onPauseChange?.(true);
    } else if (this.state === "paused") {
      this.state = "playing";
      this.callbacks.onPauseChange?.(false);
    }
  }

  setStateMenu() {
    this.state = "menu";
    this.input.reset();
  }

  triggerShake(intensity = 6, duration = 0.22) {
    if (!this.shakeEnabled) return;
    this.shakeIntensity = intensity;
    this.shakeTimer = duration;
  }

  step(dt) {
    if (this.state === "playing" && this.currentLevel) {
      if (this.input.isPausePressed()) {
        this.togglePause();
        this.input.endFrame();
        return;
      }
      if (this.input.isRestartPressed()) {
        this.restartLevel();
        this.input.endFrame();
        return;
      }

      this.updateGameplay(dt);
      this.renderFrame(dt);
    } else if (
      (this.state === "paused" ||
        this.state === "complete" ||
        this.state === "gameover" ||
        this.state === "victory") &&
      this.currentLevel
    ) {
      if (this.state === "paused" && this.input.isPausePressed()) {
        this.togglePause();
      }
      if (this.state === "victory") {
        if (Math.random() < dt * 2.8) {
          const fx = this.cameraX + 180 + Math.random() * (PHYSICS.VIEWPORT_WIDTH - 360);
          const fy = 140 + Math.random() * 260;
          this.particles.emitVictoryFireworks(fx, fy);
        }
        this.particles.update(dt);
        this.renderFrame(dt);
      } else {
        this.particles.update(dt * 0.35);
        this.renderFrame(0);
      }
    }

    this.input.endFrame();
  }

  updateGameplay(dt) {
    this.elapsedTime += dt;

    // 1. Freeze ability input
    if (this.input.isFreezePressed() && !this.player.dead) {
      const res = this.ice.tryFreeze(this.player);
      if (res.success) {
        this.audio.playFreeze();
        this.particles.emitFreezeBurst(res.zone);
      } else if (res.reason === "low_energy") {
        this.audio.playLowEnergy();
      }
    }

    // 2. Ice mechanic update & melting effects
    const { meltedZones, crackingZones } = this.ice.update(dt);
    for (const cz of crackingZones) {
      this.particles.emitCrackShards(cz);
    }
    for (const mz of meltedZones) {
      this.particles.emitMeltShatter(mz);
      this.audio.playMelt();
      this.triggerShake(4, 0.16);
    }

    // 3. World entities (moving platforms, enemies, boss)
    const worldEvents = this.world.update(dt, this.player, this.ice);
    if (worldEvents.bossHit) {
      this.audio.playBossHit();
      this.score += 500;
      this.triggerShake(9, 0.28);
      if (this.world.boss) {
        this.particles.emitSparkles(
          this.world.boss.x + this.world.boss.w * 0.5,
          this.world.boss.y + this.world.boss.h * 0.5,
          "#c084fc",
          28
        );
      }
    }
    if (worldEvents.bossDefeated) {
      this.score += 1500;
      this.audio.playPortal();
      this.triggerShake(12, 0.4);
    }

    // 4. Player movement + gravity + collisions
    const { jumped } = this.player.updateInputAndPhysics(dt, this.input);
    if (jumped) {
      this.audio.playJump();
    }

    const solids = [
      ...(this.currentLevel.platforms || []),
      ...this.world.movingPlatforms,
      ...this.world.disappearingBridges,
      ...this.world.timedGates,
      ...this.ice.getFrozenPlatforms(),
    ];
    resolvePlayerCollisions(this.player, dt, solids, this.currentLevel.width);
    this.player.updateAnimationState();

    if (
      !this.player.dead &&
      this.player.onGround &&
      Math.abs(this.player.vx) > 120 &&
      Math.random() < dt * 14
    ) {
      this.particles.emitFootstepFrost(
        this.player.x + this.player.w * 0.5,
        this.player.y + this.player.h
      );
    }

    // 5. Death / Respawn timer
    if (this.player.dead) {
      if (this.player.deathTimer <= 0) {
        if (this.player.lives <= 0) {
          this.state = "gameover";
          this.callbacks.onGameOver?.();
        } else {
          this.player.resetToSpawn(false);
          this.ice.resetAllIce();
          if (this.world.boss) {
            this.world.boss.projectiles = [];
          }
        }
      }
    } else {
      // 6. Hazards, fall abyss, and unfrozen water check
      const waterHit = checkUnfrozenWaterCollision(this.player, this.ice.zones);
      const fellOffWorld = this.player.y > PHYSICS.VIEWPORT_HEIGHT + 40;
      const hazardHit = this.world.checkHazardCollision(this.player);

      if (waterHit || fellOffWorld || hazardHit) {
        if (waterHit) {
          this.particles.emitSplash(
            this.player.x + this.player.w * 0.5,
            waterHit.y + 6
          );
        } else {
          this.particles.emitSparkles(
            this.player.x + this.player.w * 0.5,
            this.player.y + this.player.h * 0.5,
            "#fb7185",
            16
          );
        }
        const dmg = this.player.takeDamage();
        if (dmg !== "ignored") {
          this.audio.playHurt();
          this.triggerShake(8, 0.25);
        }
      }

      // 7. Crystals & Checkpoints
      const picked = this.world.collectCrystals(this.player);
      for (const c of picked) {
        this.score += c.value;
        this.audio.playCrystal(c.bonus);
        this.particles.emitSparkles(
          c.x + c.w * 0.5,
          c.y + c.h * 0.5,
          c.bonus ? "#c084fc" : "#67e8f9",
          16
        );
      }

      const cp = this.world.checkCheckpoints(this.player);
      if (cp) {
        this.score += 150;
        this.audio.playCheckpoint();
        this.hud.showCheckpointToast();
        this.particles.emitSparkles(cp.x + cp.w * 0.5, cp.y + 18, "#67e8f9", 22);
      }

      // 8. Exit Portal
      if (this.world.checkPortalReached(this.player)) {
        this.completeCurrentLevel();
      }
    }

    // 9. Camera follow + screen shake + particles + HUD
    const targetCamX = clamp(
      this.player.x + this.player.w * 0.5 - PHYSICS.VIEWPORT_WIDTH * 0.38,
      0,
      Math.max(0, this.currentLevel.width - PHYSICS.VIEWPORT_WIDTH)
    );
    this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 8);

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    this.particles.update(dt);
    this.hud.update(this.getHudSnapshot(), dt);
  }

  completeCurrentLevel() {
    this.audio.playPortal();
    const timeBonus = Math.max(0, Math.round((120 - this.elapsedTime) * 5));
    const lifeBonus = this.player.lives * 100;
    const finalLevelScore = this.score + timeBonus + lifeBonus + 300;
    this.score = finalLevelScore;

    this.totalCampaignScore += finalLevelScore;
    this.totalCampaignTime += this.elapsedTime;

    const collected = this.world.crystals.filter((c) => c.collected).length;
    const total = this.world.crystals.length;

    this.levelManager.recordCompletion(
      this.currentLevelId,
      finalLevelScore,
      this.elapsedTime,
      collected,
      total
    );

    if (this.currentLevelId === 6) {
      this.state = "victory";
      this.audio.playVictoryFanfare();
      this.particles.emitVictoryFireworks(
        this.player.x + this.player.w * 0.5,
        this.player.y - 30
      );
      this.callbacks.onVictory?.({
        score: this.levelManager.getTotalBestScore() || this.totalCampaignScore,
        time: this.totalCampaignTime,
      });
    } else {
      this.state = "complete";
      this.callbacks.onLevelComplete?.({
        levelId: this.currentLevelId,
        levelName: this.currentLevel.name,
        score: finalLevelScore,
        time: this.elapsedTime,
        collected,
        total,
        hasNext: this.levelManager.isImplemented(this.currentLevelId + 1),
      });
    }
  }

  getHudSnapshot() {
    const collected = this.world.crystals.filter((c) => c.collected).length;
    return {
      levelIndex: this.currentLevelId - 1,
      level: this.currentLevel,
      score: this.score,
      collectedCrystals: collected,
      totalCrystals: this.world.crystals.length,
      elapsedTime: this.elapsedTime,
      lives: this.player.lives,
      ice: this.ice,
      boss: this.world.boss,
    };
  }

  renderFrame(dt) {
    const shakeOffset =
      this.shakeTimer > 0
        ? {
            x: (Math.random() - 0.5) * this.shakeIntensity * 2,
            y: (Math.random() - 0.5) * this.shakeIntensity * 2,
          }
        : { x: 0, y: 0 };

    this.renderer.render({
      level: this.currentLevel,
      player: this.player,
      ice: this.ice,
      world: this.world,
      particles: this.particles,
      cameraX: this.cameraX,
      shakeOffset,
      dt,
    });
  }
}
