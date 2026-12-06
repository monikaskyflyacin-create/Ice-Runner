/**
 * Manages water surfaces, freezeable waterfalls, and temporary frozen ice platforms.
 */
export class IceMechanic {
  constructor() {
    this.maxEnergy = 100;
    this.energy = 100;
    this.regenRate = 24;
    this.freezeRange = 240;
    this.insufficientTimer = 0;
    this.zones = [];
    this.waveTime = 0;
  }

  /**
   * Loads water and waterfall zones from level definition.
   * @param {Array} waterDefs
   * @param {number} defaultDuration
   */
  loadZones(waterDefs = [], defaultDuration = 4.5) {
    this.energy = this.maxEnergy;
    this.insufficientTimer = 0;
    this.zones = waterDefs.map((w, idx) => ({
      id: w.id ?? `water-${idx}`,
      x: w.x,
      y: w.y,
      w: w.w,
      h: w.h,
      isWaterfall: Boolean(w.isWaterfall),
      ledges: w.ledges ? w.ledges.map((l) => ({ ...l })) : null,
      freezeDuration: w.freezeDuration ?? defaultDuration,
      energyCost: w.energyCost ?? 30,
      frozen: false,
      timer: 0,
      maxTimer: w.freezeDuration ?? defaultDuration,
      freezeAnim: 0,
      meltFlash: 0,
      crackTick: 0,
    }));
  }

  /**
   * Attempts to freeze the nearest valid water/waterfall zone.
   * Prevents freezing if energy is insufficient or no target is in range.
   * @param {import('./player.js').Player} player
   * @returns {{ success: boolean, reason?: string, zone?: object }}
   */
  tryFreeze(player) {
    if (player.dead) return { success: false, reason: "dead" };
    const target = this.findTargetZone(player);
    if (!target) {
      return { success: false, reason: "no_target" };
    }
    if (this.energy < target.energyCost) {
      this.insufficientTimer = 0.65;
      return { success: false, reason: "low_energy", zone: target };
    }

    this.energy = Math.max(0, this.energy - target.energyCost);
    target.frozen = true;
    target.timer = target.freezeDuration;
    target.maxTimer = target.freezeDuration;
    target.freezeAnim = 1.0;
    target.meltFlash = 0;
    target.crackTick = 0;
    player.triggerCast();

    // If player is slightly intersecting top surface of newly frozen pool, snap cleanly on top
    if (!target.isWaterfall) {
      const playerBottom = player.y + player.h;
      if (
        player.x + player.w > target.x &&
        player.x < target.x + target.w &&
        playerBottom >= target.y &&
        playerBottom <= target.y + 22
      ) {
        player.y = target.y - player.h;
        player.vy = Math.min(0, player.vy);
      }
    }

    return { success: true, zone: target };
  }

  /**
   * Updates energy regeneration, wave animation, and ice melting timers.
   * @param {number} dt
   * @returns {{ meltedZones: Array, crackingZones: Array }}
   */
  update(dt) {
    this.waveTime += dt;
    this.energy = Math.min(this.maxEnergy, this.energy + this.regenRate * dt);
    if (this.insufficientTimer > 0) {
      this.insufficientTimer = Math.max(0, this.insufficientTimer - dt);
    }

    const meltedZones = [];
    const crackingZones = [];

    for (const zone of this.zones) {
      if (zone.freezeAnim > 0) {
        zone.freezeAnim = Math.max(0, zone.freezeAnim - dt * 3.2);
      }
      if (!zone.frozen) continue;

      zone.timer -= dt;
      const ratio = zone.timer / zone.maxTimer;
      if (ratio <= 0.35 && zone.timer > 0) {
        zone.meltFlash = 0.5 + 0.5 * Math.sin(this.waveTime * 22);
        zone.crackTick += dt;
        if (zone.crackTick >= 0.22) {
          zone.crackTick = 0;
          crackingZones.push(zone);
        }
      }

      if (zone.timer <= 0) {
        zone.frozen = false;
        zone.timer = 0;
        zone.meltFlash = 0;
        meltedZones.push(zone);
      }
    }

    return { meltedZones, crackingZones };
  }

  /**
   * Returns summary of shortest active ice timer for HUD display.
   * @returns {{ activeCount: number, minRatio: number, minSeconds: number }}
   */
  getActiveIceSummary() {
    let activeCount = 0;
    let minRatio = 1;
    let minSeconds = 0;

    for (const zone of this.zones) {
      if (!zone.frozen) continue;
      activeCount += 1;
      const ratio = Math.max(0, zone.timer / zone.maxTimer);
      if (activeCount === 1 || ratio < minRatio) {
        minRatio = ratio;
        minSeconds = Math.max(0, zone.timer);
      }
    }
    return { activeCount, minRatio, minSeconds };
  }

  /**
   * Unfreezes all water zones and refills energy (on respawn/restart).
   */
  resetAllIce() {
    this.energy = this.maxEnergy;
    this.insufficientTimer = 0;
    for (const zone of this.zones) {
      zone.frozen = false;
      zone.timer = 0;
      zone.freezeAnim = 0;
      zone.meltFlash = 0;
    }
  }

  /**
   * Computes squared distance from player center to closest point on a water zone.
   * @param {import('./player.js').Player} player
   * @param {object} zone
   * @returns {number}
   */
  distanceToZone(player, zone) {
    const px = player.x + player.w * 0.5;
    const py = player.y + player.h * 0.5;
    const cx = Math.max(zone.x, Math.min(px, zone.x + zone.w));
    const cy = Math.max(zone.y, Math.min(py, zone.y + zone.h));
    const dx = px - cx;
    const dy = py - cy;
    return Math.hypot(dx, dy);
  }

  /**
   * Finds the best freezeable water zone within range of the player.
   * Prefers unfrozen zones in the player's facing direction.
   * @param {import('./player.js').Player} player
   * @returns {object|null}
   */
  findTargetZone(player) {
    const px = player.x + player.w * 0.5;
    let bestZone = null;
    let bestScore = Infinity;

    for (const zone of this.zones) {
      if (zone.frozen) continue;
      const dist = this.distanceToZone(player, zone);
      if (dist > this.freezeRange) continue;

      const zoneCenterX = zone.x + zone.w * 0.5;
      const inFront = (zoneCenterX - px) * player.facing >= -20;
      const score = dist + (inFront ? 0 : 75);
      if (score < bestScore) {
        bestScore = score;
        bestZone = zone;
      }
    }
    return bestZone;
  }

  /**
   * Returns solid platform rectangles representing currently frozen water & waterfall ledges.
   * @returns {Array}
   */
  getFrozenPlatforms() {
    const platforms = [];
    for (const zone of this.zones) {
      if (!zone.frozen) continue;
      if (zone.isWaterfall) {
        if (zone.ledges && zone.ledges.length > 0) {
          for (const ledge of zone.ledges) {
            platforms.push({
              x: ledge.x,
              y: ledge.y,
              w: ledge.w,
              h: ledge.h ?? 18,
              oneWay: true,
              isIce: true,
              zoneRef: zone,
            });
          }
        } else {
          // Auto-generate climbable ice shelves along waterfall height
          const stepGap = 62;
          for (let sy = zone.y + 24; sy < zone.y + zone.h - 16; sy += stepGap) {
            platforms.push({
              x: zone.x - 6,
              y: sy,
              w: zone.w + 12,
              h: 18,
              oneWay: true,
              isIce: true,
              zoneRef: zone,
            });
          }
        }
      } else {
        platforms.push({
          x: zone.x,
          y: zone.y,
          w: zone.w,
          h: Math.min(26, zone.h),
          oneWay: false,
          isIce: true,
          zoneRef: zone,
        });
      }
    }
    return platforms;
  }
}
