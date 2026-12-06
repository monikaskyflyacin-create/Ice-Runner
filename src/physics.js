/**
 * Core physics constants and helpers for Frostbound.
 * Virtual resolution is 1280x720 with pixel/second units.
 */
export const PHYSICS = {
  VIEWPORT_WIDTH: 1280,
  VIEWPORT_HEIGHT: 720,
  GRAVITY: 1950,
  MAX_FALL_SPEED: 920,
  PLAYER_WIDTH: 30,
  PLAYER_HEIGHT: 46,
  MOVE_SPEED: 315,
  GROUND_ACCEL: 2600,
  GROUND_DECEL: 2900,
  AIR_ACCEL: 1900,
  AIR_DECEL: 1300,
  ICE_DECEL: 1550,
  JUMP_VELOCITY: -720,
  COYOTE_TIME: 0.1,
  JUMP_BUFFER_TIME: 0.12,
  MAX_DT: 0.05,
};

/**
 * Linearly approaches target value by delta step.
 * @param {number} current
 * @param {number} target
 * @param {number} maxDelta
 * @returns {number}
 */
export function approach(current, target, maxDelta) {
  if (current < target) return Math.min(current + maxDelta, target);
  if (current > target) return Math.max(current - maxDelta, target);
  return target;
}

/**
 * Clamps a numeric value between min and max.
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
