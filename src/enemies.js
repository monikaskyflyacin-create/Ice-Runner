import { rectsOverlap } from "./collision.js";

/**
 * Manages moving platforms, disappearing ice bridges, timed gates,
 * patrolling frost sentinels, moving crystal blockers, falling icicles,
 * and the Level 6 Eternal Frost Guardian boss encounter.
 */
export class WorldEntities {
  constructor() {
    this.movingPlatforms = [];
    this.disappearingBridges = [];
    this.timedGates = [];
    this.enemies = [];
    this.fallingHazards = [];
    this.crystals = [];
    this.checkpoints = [];
    this.boss = null;
    this.portal = null;
    this.time = 0;
  }

  loadFromLevel(level) {
    this.time = 0;

    this.movingPlatforms = (level.movingPlatforms || []).map((mp) => ({
      ...mp,
      startX: mp.x,
      startY: mp.y,
      dx: 0,
      dy: 0,
      phase: mp.phase ?? 0,
    }));

    this.disappearingBridges = (level.disappearingBridges || []).map((db) => ({
      ...db,
      state: "solid", // solid | shaking | gone
      timer: 0,
      shakeDuration: db.shakeDuration ?? 0.65,
      respawnDuration: db.respawnDuration ?? 2.4,
      disabled: false,
      isIce: true,
    }));

    this.timedGates = (level.timedGates || []).map((g) => ({
      ...g,
      cycle: g.cycle ?? 3.6,
      openRatio: g.openRatio ?? 0.5,
      phase: g.phase ?? 0,
      disabled: false,
    }));

    this.enemies = (level.enemies || []).map((e) => ({
      ...e,
      startX: e.x,
      startY: e.y,
      vx: e.speed ?? 95,
      dir: e.dir ?? 1,
      minX: e.minX ?? e.x - 80,
      maxX: e.maxX ?? e.x + 80,
      minY: e.minY ?? e.y - 60,
      maxY: e.maxY ?? e.y + 60,
      phase: e.phase ?? 0,
    }));

    this.fallingHazards = (level.fallingHazards || []).map((fh) => ({
      ...fh,
      startX: fh.x,
      startY: fh.y,
      vy: 0,
      state: "idle", // idle | warning | falling | cooldown
      timer: fh.initialDelay ?? 0,
      fallSpeed: fh.fallSpeed ?? 380,
      maxY: fh.maxY ?? 720,
      respawnDelay: fh.respawnDelay ?? 1.8,
    }));

    this.crystals = (level.crystals || []).map((c, idx) => ({
      id: c.id ?? `crystal-${idx}`,
      x: c.x,
      y: c.y,
      w: 24,
      h: 28,
      value: c.bonus ? 250 : 100,
      bonus: Boolean(c.bonus),
      collected: false,
      phase: idx * 0.7,
    }));

    this.checkpoints = (level.checkpoints || []).map((cp, idx) => ({
      id: cp.id ?? `cp-${idx}`,
      x: cp.x,
      y: cp.y,
      w: 32,
      h: 52,
      activated: false,
    }));

    this.portal = level.portal ? { ...level.portal, locked: Boolean(level.boss) } : null;

    if (level.boss) {
      this.boss = {
        ...level.boss,
        hp: level.boss.maxHp ?? 3,
        maxHp: level.boss.maxHp ?? 3,
        phase: 1,
        vx: 110,
        dir: 1,
        state: "patrol", // patrol | charging | stunned | defeated
        stateTimer: 2.0,
        attackTimer: 2.6,
        projectiles: [],
        hurtFlash: 0,
        weakPoint: { ...level.boss.weakPoint },
      };
    } else {
      this.boss = null;
    }
  }

  /**
   * Updates all moving platforms, obstacles, enemies, hazards, and boss logic.
   * @param {number} dt
   * @param {import('./player.js').Player} player
   * @param {import('./iceMechanic.js').IceMechanic} ice
   */
  update(dt, player, ice) {
    this.time += dt;
    const events = {
      bossHit: false,
      bossDefeated: false,
    };

    // Moving platforms
    for (const mp of this.movingPlatforms) {
      const prevX = mp.x;
      const prevY = mp.y;
      const t = this.time * (mp.speed ?? 1.4) + mp.phase;
      if (mp.rangeX) {
        mp.x = mp.startX + Math.sin(t) * mp.rangeX;
      }
      if (mp.rangeY) {
        mp.y = mp.startY + Math.sin(t) * mp.rangeY;
      }
      mp.dx = mp.x - prevX;
      mp.dy = mp.y - prevY;
    }

    // Disappearing ice bridges
    for (const db of this.disappearingBridges) {
      if (db.state === "solid") {
        if (player.standingPlatform === db) {
          db.state = "shaking";
          db.timer = db.shakeDuration;
        }
      } else if (db.state === "shaking") {
        db.timer -= dt;
        if (db.timer <= 0) {
          db.state = "gone";
          db.disabled = true;
          db.timer = db.respawnDuration;
        }
      } else if (db.state === "gone") {
        db.timer -= dt;
        if (db.timer <= 0) {
          db.state = "solid";
          db.disabled = false;
        }
      }
    }

    // Timed frost gates
    for (const g of this.timedGates) {
      const cyclePos = ((this.time + g.phase) % g.cycle) / g.cycle;
      g.disabled = cyclePos < g.openRatio;
    }

    // Patrol enemies & moving crystal blockers
    for (const e of this.enemies) {
      if (e.type === "blocker-vertical" || e.type === "bat") {
        const prevY = e.y;
        const t = this.time * (e.freq ?? 2.0) + e.phase;
        if (e.type === "bat") {
          e.x = e.startX + Math.sin(t * 0.7) * (e.rangeX ?? 75);
          e.y = e.startY + Math.cos(t * 1.4) * (e.rangeY ?? 30);
        } else {
          const mid = (e.minY + e.maxY) * 0.5;
          const amp = (e.maxY - e.minY) * 0.5;
          e.y = mid + Math.sin(t) * amp;
        }
        e.dy = e.y - prevY;
      } else {
        e.x += e.vx * e.dir * dt;
        if (e.x <= e.minX) {
          e.x = e.minX;
          e.dir = 1;
        } else if (e.x + e.w >= e.maxX) {
          e.x = e.maxX - e.w;
          e.dir = -1;
        }
      }
    }

    // Falling icicles & falling ice blocks
    for (const fh of this.fallingHazards) {
      if (fh.state === "idle") {
        const px = player.x + player.w * 0.5;
        const nearX = Math.abs(px - (fh.x + fh.w * 0.5)) < (fh.triggerDist ?? 130);
        if (fh.autoCycle || (nearX && player.y > fh.y - 20)) {
          fh.state = "warning";
          fh.timer = fh.warningTime ?? 0.45;
        }
      } else if (fh.state === "warning") {
        fh.timer -= dt;
        if (fh.timer <= 0) {
          fh.state = "falling";
          fh.vy = fh.fallSpeed * 0.35;
        }
      } else if (fh.state === "falling") {
        fh.vy = Math.min(fh.fallSpeed, fh.vy + 900 * dt);
        fh.y += fh.vy * dt;
        if (fh.y >= fh.maxY) {
          fh.state = "cooldown";
          fh.timer = fh.respawnDelay;
        }
      } else if (fh.state === "cooldown") {
        fh.timer -= dt;
        if (fh.timer <= 0) {
          fh.x = fh.startX;
          fh.y = fh.startY;
          fh.vy = 0;
          fh.state = "idle";
        }
      }
    }

    // Level 6 Boss: The Eternal Frost Guardian
    if (this.boss && this.boss.state !== "defeated") {
      this.updateBoss(dt, player, ice, events);
    }

    return events;
  }

  updateBoss(dt, player, ice, events) {
    const b = this.boss;
    if (b.hurtFlash > 0) b.hurtFlash = Math.max(0, b.hurtFlash - dt);

    // Boss Puzzle Mechanic:
    // The boss floats above a central frost basin with 2 arcane water conduits.
    // When the player freezes the target frost conduit (weakPointZoneId) and
    // leaps onto the frozen conduit / hits the glowing Rune Seal, or lures the
    // boss into a frozen frost spire, the Guardian's shield shatters and it takes 1 damage!
    const targetZone = ice.zones.find((z) => z.id === b.currentTargetZoneId);
    if (b.sealObj && targetZone && targetZone.frozen) {
      b.sealObj.active = true;
      if (!player.dead && rectsOverlap(player, b.sealObj)) {
        b.hp -= 1;
        b.hurtFlash = 0.75;
        events.bossHit = true;
        targetZone.frozen = false;
        targetZone.timer = 0;

        if (b.hp <= 0) {
          b.state = "defeated";
          b.projectiles = [];
          events.bossDefeated = true;
          if (this.portal) this.portal.locked = false;
          return;
        }

        b.phase = b.maxHp - b.hp + 1;
        // Alternate conduit seal between left and right boss conduits
        const idx = b.conduitZones.indexOf(b.currentTargetZoneId);
        const nextIdx = (idx + 1) % b.conduitZones.length;
        b.currentTargetZoneId = b.conduitZones[nextIdx];
        b.sealObj = { ...b.seals[nextIdx], active: false };
      }
    } else if (b.sealObj) {
      b.sealObj.active = false;
    }

    // Boss horizontal hover & frost orb volleys
    const speedMult = 1 + (b.phase - 1) * 0.35;
    b.x += b.vx * b.dir * speedMult * dt;
    b.y = b.baseY + Math.sin(this.time * 2.4) * 18;
    if (b.x <= b.minX) {
      b.x = b.minX;
      b.dir = 1;
    } else if (b.x + b.w >= b.maxX) {
      b.x = b.maxX - b.w;
      b.dir = -1;
    }

    b.attackTimer -= dt * speedMult;
    if (b.attackTimer <= 0) {
      b.attackTimer = 2.1;
      const cx = b.x + b.w * 0.5;
      const cy = b.y + b.h * 0.6;
      const px = player.x + player.w * 0.5;
      const py = player.y + player.h * 0.5;
      const angle = Math.atan2(py - cy, px - cx);
      const count = b.phase >= 2 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const spread = count === 2 ? (i === 0 ? -0.18 : 0.18) : 0;
        const speed = 230 + (b.phase - 1) * 45;
        b.projectiles.push({
          x: cx - 9,
          y: cy - 9,
          w: 18,
          h: 18,
          vx: Math.cos(angle + spread) * speed,
          vy: Math.sin(angle + spread) * speed,
          life: 4.5,
        });
      }
    }

    for (let i = b.projectiles.length - 1; i >= 0; i--) {
      const proj = b.projectiles[i];
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.life -= dt;
      if (proj.life <= 0) {
        b.projectiles.splice(i, 1);
      }
    }
  }

  /**
   * Checks whether player collides with any damaging enemy, hazard, or boss projectile.
   * @param {import('./player.js').Player} player
   * @returns {boolean}
   */
  checkHazardCollision(player) {
    if (player.dead) return false;
    const pBox = { x: player.x + 4, y: player.y + 4, w: player.w - 8, h: player.h - 6 };

    for (const e of this.enemies) {
      if (rectsOverlap(pBox, e)) return true;
    }
    for (const fh of this.fallingHazards) {
      if (fh.state === "falling" && rectsOverlap(pBox, fh)) return true;
    }
    if (this.boss && this.boss.state !== "defeated") {
      if (rectsOverlap(pBox, { x: this.boss.x + 8, y: this.boss.y + 8, w: this.boss.w - 16, h: this.boss.h - 16 })) {
        return true;
      }
      for (const proj of this.boss.projectiles) {
        if (rectsOverlap(pBox, proj)) return true;
      }
    }
    return false;
  }

  /**
   * Collects any crystals overlapping the player.
   * @param {import('./player.js').Player} player
   * @returns {Array}
   */
  collectCrystals(player) {
    const collected = [];
    for (const c of this.crystals) {
      if (!c.collected && rectsOverlap(player, c)) {
        c.collected = true;
        collected.push(c);
      }
    }
    return collected;
  }

  /**
   * Activates any unvisited checkpoint overlapping the player.
   * @param {import('./player.js').Player} player
   * @returns {object|null}
   */
  checkCheckpoints(player) {
    for (const cp of this.checkpoints) {
      if (!cp.activated && rectsOverlap(player, cp)) {
        cp.activated = true;
        player.setCheckpoint(cp.x, cp.y - player.h + cp.h - 4);
        return cp;
      }
    }
    return null;
  }

  /**
   * Checks if player has reached an unlocked exit portal.
   * @param {import('./player.js').Player} player
   * @returns {boolean}
   */
  checkPortalReached(player) {
    if (!this.portal || this.portal.locked) return false;
    return rectsOverlap(player, this.portal);
  }
}
