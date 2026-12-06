/**
 * Keyboard input handler supporting held keys and single-frame pressed triggers.
 * Controls:
 *  - A / ArrowLeft: Move left
 *  - D / ArrowRight: Move right
 *  - Space / W / ArrowUp: Jump
 *  - F: Freeze nearby water
 *  - R: Restart level
 *  - Escape: Pause / Resume
 */
export class InputManager {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.boundKeyDown = (e) => this.onKeyDown(e);
    this.boundKeyUp = (e) => this.onKeyUp(e);
    this.boundBlur = () => this.reset();

    window.addEventListener("keydown", this.boundKeyDown);
    window.addEventListener("keyup", this.boundKeyUp);
    window.addEventListener("blur", this.boundBlur);
  }

  /** @param {KeyboardEvent} e */
  onKeyDown(e) {
    const code = e.code;
    if (
      code === "Space" ||
      code === "ArrowUp" ||
      code === "ArrowDown" ||
      code === "ArrowLeft" ||
      code === "ArrowRight"
    ) {
      e.preventDefault();
    }
    if (!this.held.has(code)) {
      this.pressed.add(code);
    }
    this.held.add(code);
  }

  /** @param {KeyboardEvent} e */
  onKeyUp(e) {
    this.held.delete(e.code);
  }

  isLeftHeld() {
    return this.held.has("KeyA") || this.held.has("ArrowLeft");
  }

  isRightHeld() {
    return this.held.has("KeyD") || this.held.has("ArrowRight");
  }

  isJumpPressed() {
    return (
      this.pressed.has("Space") ||
      this.pressed.has("KeyW") ||
      this.pressed.has("ArrowUp")
    );
  }

  isJumpHeld() {
    return (
      this.held.has("Space") ||
      this.held.has("KeyW") ||
      this.held.has("ArrowUp")
    );
  }

  isFreezePressed() {
    return this.pressed.has("KeyF");
  }

  isRestartPressed() {
    return this.pressed.has("KeyR");
  }

  isPausePressed() {
    return this.pressed.has("Escape");
  }

  endFrame() {
    this.pressed.clear();
  }

  reset() {
    this.held.clear();
    this.pressed.clear();
  }

  destroy() {
    window.removeEventListener("keydown", this.boundKeyDown);
    window.removeEventListener("keyup", this.boundKeyUp);
    window.removeEventListener("blur", this.boundBlur);
  }
}
