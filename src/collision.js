/**
 * Axis-Aligned Bounding Box (AABB) collision utilities and player world resolution.
 */

/**
 * Checks whether two AABB rectangles intersect.
 * @param {{x:number,y:number,w:number,h:number}} a
 * @param {{x:number,y:number,w:number,h:number}} b
 * @returns {boolean}
 */
export function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

/**
 * Resolves player movement against solid platforms, moving platforms,
 * frozen ice bridges, and closed frost gates using X-then-Y sweep.
 *
 * @param {import('./player.js').Player} player
 * @param {number} dt
 * @param {Array} solids
 * @param {number} worldWidth
 */
export function resolvePlayerCollisions(player, dt, solids, worldWidth) {
  if (player.dead) return;

  // Horizontal move + resolve
  player.x += player.vx * dt;
  if (player.x < 0) {
    player.x = 0;
    player.vx = 0;
  } else if (player.x + player.w > worldWidth) {
    player.x = worldWidth - player.w;
    player.vx = 0;
  }

  for (const s of solids) {
    if (s.oneWay || s.disabled) continue;
    if (rectsOverlap(player, s)) {
      if (player.vx > 0) {
        player.x = s.x - player.w;
        player.vx = 0;
      } else if (player.vx < 0) {
        player.x = s.x + s.w;
        player.vx = 0;
      }
    }
  }

  // Vertical move + resolve
  const prevBottom = player.y + player.h;
  player.y += player.vy * dt;
  player.onGround = false;
  player.onIce = false;
  player.standingPlatform = null;

  for (const s of solids) {
    if (s.disabled) continue;
    if (!rectsOverlap(player, s)) continue;

    if (s.oneWay) {
      // One-way platform: only collide from above when falling
      if (player.vy >= 0 && prevBottom <= s.y + 10) {
        player.y = s.y - player.h;
        player.vy = 0;
        player.onGround = true;
        player.onIce = Boolean(s.isIce);
        player.standingPlatform = s;
      }
      continue;
    }

    if (player.vy >= 0) {
      player.y = s.y - player.h;
      player.vy = 0;
      player.onGround = true;
      player.onIce = Boolean(s.isIce);
      player.standingPlatform = s;
    } else if (player.vy < 0) {
      player.y = s.y + s.h;
      player.vy = 0;
    }
  }
}

/**
 * Checks whether player intersects any active deadly water zone (unfrozen water).
 * @param {import('./player.js').Player} player
 * @param {Array} waterZones
 * @returns {object|null}
 */
export function checkUnfrozenWaterCollision(player, waterZones) {
  // Slightly inset player hitbox for fair water surface contact
  const insetBox = {
    x: player.x + 5,
    y: player.y + 8,
    w: player.w - 10,
    h: player.h - 10,
  };
  for (const zone of waterZones) {
    if (zone.frozen || zone.isWaterfall) continue;
    if (rectsOverlap(insetBox, zone)) {
      return zone;
    }
  }
  return null;
}
