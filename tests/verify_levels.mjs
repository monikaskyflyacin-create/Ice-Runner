/**
 * Automated gameplay & physics test suite for all 6 levels of Frostbound.
 * Run with: node tests/verify_levels.mjs
 */
import assert from "node:assert/strict";

globalThis.window = {
  addEventListener() {},
  removeEventListener() {},
  innerWidth: 1280,
  innerHeight: 720,
};
globalThis.document = {
  getElementById() {
    return {
      classList: { add() {}, remove() {}, toggle() {} },
      style: {},
      textContent: "",
    };
  },
};
globalThis.localStorage = {
  _data: new Map(),
  getItem(k) { return this._data.get(k) ?? null; },
  setItem(k, v) { this._data.set(k, String(v)); },
};

const { Player } = await import("../src/player.js");
const { InputManager } = await import("../src/input.js");
const { resolvePlayerCollisions, checkUnfrozenWaterCollision } = await import("../src/collision.js");
const { IceMechanic } = await import("../src/iceMechanic.js");
const { WorldEntities } = await import("../src/enemies.js");
const { LevelManager } = await import("../src/levelManager.js");

const lm = new LevelManager();
const loadedLevels = [];
for (let id = 1; id <= 6; id++) {
  const mod = await import(`../src/levels/level${id}.js`);
  const level = mod[`level${id}`];
  assert.ok(level, `Level ${id} export missing`);
  lm.registerLevel(id, level);
  loadedLevels.push({ id, level });
}

for (const { id, level } of loadedLevels) {

  const player = new Player(level.spawn.x, level.spawn.y);
  const input = new InputManager();
  const ice = new IceMechanic();
  const world = new WorldEntities();

  ice.loadZones(level.waterZones, level.defaultIceDuration ?? 4.5);
  world.loadFromLevel(level);

  const step = (frames = 1) => {
    for (let i = 0; i < frames; i++) {
      ice.update(1 / 60);
      world.update(1 / 60, player, ice);
      player.updateInputAndPhysics(1 / 60, input);
      const solids = [
        ...(level.platforms || []),
        ...world.movingPlatforms,
        ...world.disappearingBridges,
        ...world.timedGates,
        ...ice.getFrozenPlatforms(),
      ];
      resolvePlayerCollisions(player, 1 / 60, solids, level.width);
      player.updateAnimationState();
      input.endFrame();
    }
  };

  step(20);
  assert.equal(player.onGround, true, `L${id}: grounded at spawn`);

  // Movement & jump
  const x0 = player.x;
  input.held.add("KeyD");
  step(12);
  input.held.clear();
  assert.ok(player.x > x0, `L${id}: horizontal movement`);

  const y0 = player.y;
  input.pressed.add("Space");
  input.held.add("Space");
  step(10);
  input.held.clear();
  assert.ok(player.y < y0, `L${id}: jump`);

  // Energy exhaustion guard
  ice.energy = 0;
  const z0 = ice.zones[0];
  player.x = Math.max(0, z0.x - 20);
  player.y = z0.y - player.h;
  const lowEnergyRes = ice.tryFreeze(player);
  assert.equal(lowEnergyRes.success, false, `L${id}: prevents freezing without energy`);
  assert.equal(lowEnergyRes.reason, "low_energy");

  // Water freeze + stand + melt
  for (const z of ice.zones) {
    ice.energy = 100;
    player.x = Math.max(0, z.x - 20);
    player.y = z.y - player.h;
    player.vx = 0;
    player.vy = 0;
    const res = ice.tryFreeze(player);
    assert.equal(res.success, true, `L${id}: freezes ${z.id}`);

    if (!z.isWaterfall) {
      player.x = z.x + z.w * 0.5 - player.w * 0.5;
      player.y = z.y - player.h;
      player.vy = 0;
      step(10);
      assert.equal(player.onGround, true, `L${id}: stands on frozen ${z.id}`);
      assert.equal(checkUnfrozenWaterCollision(player, ice.zones), null);
    } else if (z.ledges?.length) {
      player.x = z.ledges[0].x + 8;
      player.y = z.ledges[0].y - player.h;
      player.vy = 0;
      step(10);
      assert.equal(player.onGround, true, `L${id}: stands on waterfall ledge of ${z.id}`);
    }

    step(Math.ceil((z.freezeDuration + 0.3) * 60));
    assert.equal(z.frozen, false, `L${id}: ${z.id} melts automatically`);
  }

  // Moving platforms carry check
  for (const mp of world.movingPlatforms) {
    player.x = mp.x + 12;
    player.y = mp.y - player.h;
    player.vy = 0;
    step(15);
    assert.equal(player.standingPlatform, mp, `L${id}: stands on moving platform`);
  }

  // Disappearing bridges
  for (const db of world.disappearingBridges) {
    player.x = db.x + 10;
    player.y = db.y - player.h;
    player.vy = 0;
    step(5);
    assert.equal(player.standingPlatform, db, `L${id}: stands on disappearing bridge`);
    step(Math.ceil((db.shakeDuration + 0.1) * 60));
    assert.equal(db.state, "gone", `L${id}: disappearing bridge melts/shatters`);
    step(Math.ceil((db.respawnDuration + 0.1) * 60));
    assert.equal(db.state, "solid", `L${id}: disappearing bridge respawns`);
  }

  // Boss puzzle in Level 6
  if (world.boss) {
    assert.equal(world.portal.locked, true);
    while (world.boss.state !== "defeated") {
      const z = ice.zones.find((item) => item.id === world.boss.currentTargetZoneId);
      ice.energy = 100;
      player.x = z.x + 10;
      player.y = z.y - player.h;
      assert.equal(ice.tryFreeze(player).success, true);
      player.x = world.boss.sealObj.x;
      player.y = world.boss.sealObj.y;
      world.update(1 / 60, player, ice);
    }
    assert.equal(world.portal.locked, false);
  }

  // Portal & progression unlock
  player.x = world.portal.x;
  player.y = world.portal.y;
  assert.equal(world.checkPortalReached(player), true, `L${id}: portal reached`);
  lm.recordCompletion(id, 1500, 42, world.crystals.length, world.crystals.length);
  if (id < 6) {
    assert.equal(lm.isUnlocked(id + 1), true, `L${id}: unlocks level ${id + 1}`);
  }

  console.log(`PASS: ${level.name}`);
}

assert.equal(lm.getCompletedCount(), 6, "All 6 levels marked completed");
console.log("ALL 6 LEVELS VERIFIED SUCCESSFULLY.");
