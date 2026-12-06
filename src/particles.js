/**
 * Procedural particle system for snowfall, freezing bursts, ice melting shards,
 * crystal pickups, portal motes, and boss effects.
 */
export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.snowflakes = [];
    this.heavySnow = true;
    this.initSnow(110);
  }

  initSnow(count = 110) {
    this.snowflakes = [];
    for (let i = 0; i < count; i++) {
      this.snowflakes.push({
        x: Math.random() * 1280,
        y: Math.random() * 720,
        r: 1 + Math.random() * 2.6,
        vy: 28 + Math.random() * 48,
        vx: -18 - Math.random() * 24,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.35 + Math.random() * 0.55,
      });
    }
  }

  setHeavySnow(enabled) {
    this.heavySnow = enabled;
    const targetCount = enabled ? 120 : 45;
    if (this.snowflakes.length !== targetCount) {
      this.initSnow(targetCount);
    }
  }

  /**
   * Emits crystalline shards when a water zone freezes.
   * @param {object} zone
   */
  emitFreezeBurst(zone) {
    const count = Math.min(34, Math.max(16, Math.floor(zone.w / 8)));
    for (let i = 0; i < count; i++) {
      const px = zone.x + Math.random() * zone.w;
      const py = zone.isWaterfall
        ? zone.y + Math.random() * zone.h
        : zone.y + Math.random() * 14;
      const angle = -Math.PI * Math.random();
      const speed = 50 + Math.random() * 160;
      this.particles.push({
        x: px,
        y: py,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        size: 2.5 + Math.random() * 4,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        color: Math.random() > 0.35 ? "#67e8f9" : "#f0f9ff",
        shape: "diamond",
        gravity: 280,
      });
    }
  }

  /**
   * Emits small warning ice shards while a frozen bridge is cracking.
   * @param {object} zone
   */
  emitCrackShards(zone) {
    for (let i = 0; i < 4; i++) {
      this.particles.push({
        x: zone.x + Math.random() * zone.w,
        y: zone.isWaterfall ? zone.y + Math.random() * zone.h : zone.y + 8,
        vx: (Math.random() - 0.5) * 60,
        vy: 30 + Math.random() * 80,
        size: 2 + Math.random() * 3,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        color: "#bae6fd",
        shape: "shard",
        gravity: 420,
      });
    }
  }

  /**
   * Emits shattering ice & water droplets when a frozen zone melts completely.
   * @param {object} zone
   */
  emitMeltShatter(zone) {
    const count = Math.min(28, Math.max(12, Math.floor(zone.w / 10)));
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: zone.x + Math.random() * zone.w,
        y: zone.isWaterfall ? zone.y + Math.random() * zone.h : zone.y + 6,
        vx: (Math.random() - 0.5) * 140,
        vy: -70 - Math.random() * 110,
        size: 2.5 + Math.random() * 3.5,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        color: i % 2 === 0 ? "#38bdf8" : "#e0f2fe",
        shape: i % 2 === 0 ? "circle" : "shard",
        gravity: 540,
      });
    }
  }

  /**
   * Emits sparkle burst on crystal pickup, checkpoint activation, or boss hit.
   */
  emitSparkles(x, y, color = "#67e8f9", count = 18) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const spd = 60 + Math.random() * 170;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2.5 + Math.random() * 3.5,
        life: 0.4 + Math.random() * 0.4,
        maxLife: 0.8,
        color,
        shape: "diamond",
        gravity: 140,
      });
    }
  }

  emitSplash(x, y) {
    for (let i = 0; i < 20; i++) {
      const a = -Math.PI * (0.15 + Math.random() * 0.7);
      const spd = 90 + Math.random() * 180;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2.5 + Math.random() * 3,
        life: 0.5 + Math.random() * 0.3,
        maxLife: 0.8,
        color: "#38bdf8",
        shape: "circle",
        gravity: 600,
      });
    }
  }

  emitFootstepFrost(x, y) {
    this.particles.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y - 2,
      vx: (Math.random() - 0.5) * 32,
      vy: -16 - Math.random() * 24,
      size: 1.8 + Math.random() * 2,
      life: 0.25 + Math.random() * 0.2,
      maxLife: 0.45,
      color: "#bae6fd",
      shape: "circle",
      gravity: 40,
    });
  }

  emitVictoryFireworks(x, y) {
    const colors = ["#67e8f9", "#38bdf8", "#c084fc", "#f0f9ff"];
    const color = colors[Math.floor(Math.random() * colors.length)];
    this.emitSparkles(x, y, color, 22);
  }

  update(dt) {
    for (const s of this.snowflakes) {
      s.phase += dt * 1.6;
      s.x += (s.vx + Math.sin(s.phase) * 14) * dt;
      s.y += s.vy * dt;
      if (s.y > 725) {
        s.y = -6;
        s.x = Math.random() * 1280;
      }
      if (s.x < -8) s.x = 1286;
      if (s.x > 1286) s.x = -6;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    if (this.particles.length > 320) {
      this.particles.splice(0, this.particles.length - 320);
    }
  }

  clearWorldParticles() {
    this.particles = [];
  }
}
