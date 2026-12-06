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
    }));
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
