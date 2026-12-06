import { PHYSICS, approach } from "./physics.js";

/**
 * Player entity handling horizontal movement, jumping, gravity,
 * coyote time, jump buffering, ice-casting state, and respawn.
 */
export class Player {
  constructor(spawnX = 80, spawnY = 480) {
    this.w = PHYSICS.PLAYER_WIDTH;
    this.h = PHYSICS.PLAYER_HEIGHT;
    this.spawnX = spawnX;
    this.spawnY = spawnY;
    this.maxLives = 3;
    this.lives = this.maxLives;
    this.resetToSpawn(true);
  }

  /**
   * Resets player position and velocity to current checkpoint/spawn.
   * @param {boolean} resetLives
   */
  resetToSpawn(resetLives = false) {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.onGround = false;
    this.onIce = false;
    this.standingPlatform = null;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.castTimer = 0;
    this.invincibleTimer = 0.8;
    this.hurtTimer = 0;
    this.animTime = 0;
    this.animState = "idle";
    this.dead = false;
    this.deathTimer = 0;
    if (resetLives) {
      this.lives = this.maxLives;
    }
  }

  /**
   * Updates spawn point when activating a checkpoint.
   * @param {number} x
   * @param {number} y
   */
  setCheckpoint(x, y) {
    this.spawnX = x;
    this.spawnY = y;
  }

  /**
   * Processes player input and integrates velocities before collision resolution.
   * @param {number} dt
   * @param {import('./input.js').InputManager} input
   * @returns {{ jumped: boolean }}
   */
  updateInputAndPhysics(dt, input) {
    this.animTime += dt;
    if (this.castTimer > 0) this.castTimer = Math.max(0, this.castTimer - dt);
    if (this.invincibleTimer > 0) this.invincibleTimer = Math.max(0, this.invincibleTimer - dt);
    if (this.hurtTimer > 0) this.hurtTimer = Math.max(0, this.hurtTimer - dt);

    if (this.dead) {
      this.deathTimer = Math.max(0, this.deathTimer - dt);
      return { jumped: false };
    }

    // Carry player along with moving platform from current step
    if (this.onGround && this.standingPlatform) {
      if (this.standingPlatform.dx) this.x += this.standingPlatform.dx;
      if (this.standingPlatform.dy) this.y += this.standingPlatform.dy;
    }

    const moveDir = (input.isRightHeld() ? 1 : 0) - (input.isLeftHeld() ? 1 : 0);
    if (moveDir !== 0) {
      this.facing = moveDir;
      const accel = this.onGround ? PHYSICS.GROUND_ACCEL : PHYSICS.AIR_ACCEL;
      this.vx = approach(this.vx, moveDir * PHYSICS.MOVE_SPEED, accel * dt);
    } else {
      const decel = this.onGround
        ? this.onIce
          ? PHYSICS.ICE_DECEL
          : PHYSICS.GROUND_DECEL
        : PHYSICS.AIR_DECEL;
      this.vx = approach(this.vx, 0, decel * dt);
    }

    // Coyote time & jump buffer
    if (this.onGround) {
      this.coyoteTimer = PHYSICS.COYOTE_TIME;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (input.isJumpPressed()) {
      this.jumpBufferTimer = PHYSICS.JUMP_BUFFER_TIME;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    let jumped = false;
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = PHYSICS.JUMP_VELOCITY;
      this.onGround = false;
      this.onIce = false;
      this.standingPlatform = null;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      jumped = true;
    }

    // Variable jump height for crisp control
    if (!input.isJumpHeld() && this.vy < -240) {
      this.vy += PHYSICS.GRAVITY * 1.45 * dt;
    }

    // Gravity
    this.vy = Math.min(PHYSICS.MAX_FALL_SPEED, this.vy + PHYSICS.GRAVITY * dt);

    return { jumped };
  }

  /**
   * Updates animation state label after collision resolution.
   */
  updateAnimationState() {
    if (this.dead) {
      this.animState = "hurt";
    } else if (this.castTimer > 0) {
      this.animState = "cast";
    } else if (!this.onGround) {
      this.animState = this.vy < 0 ? "jump" : "fall";
    } else if (Math.abs(this.vx) > 20) {
      this.animState = "run";
    } else {
      this.animState = "idle";
    }
  }

  /**
   * Triggers frost cast animation timer.
   */
  triggerCast() {
    this.castTimer = 0.28;
  }

  /**
   * Applies damage to the player. Returns "gameover" if out of lives, "respawn" otherwise, or "ignored".
   * @returns {"ignored"|"respawn"|"gameover"}
   */
  takeDamage() {
    if (this.dead || this.invincibleTimer > 0) {
      return "ignored";
    }
    this.lives -= 1;
    this.hurtTimer = 0.45;
    if (this.lives <= 0) {
      this.dead = true;
      this.deathTimer = 0.65;
      return "gameover";
    }
    this.dead = true;
    this.deathTimer = 0.45;
    return "respawn";
  }

  getBounds() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }
}
