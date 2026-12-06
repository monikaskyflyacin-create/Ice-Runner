import { PHYSICS } from "./physics.js";

const THEME_PALETTES = {
  forest: {
    skyTop: "#061028",
    skyMid: "#0d234d",
    skyBot: "#183e73",
    auroraA: "rgba(34, 211, 238, 0.22)",
    auroraB: "rgba(139, 92, 246, 0.16)",
    mountainFar: "#0b1a3a",
    mountainNear: "#102854",
    platformBody: "#162a52",
    platformRim: "#38bdf8",
    snowCap: "#e0f2fe",
  },
  cave: {
    skyTop: "#050718",
    skyMid: "#0d1338",
    skyBot: "#1a1f52",
    auroraA: "rgba(56, 189, 248, 0.2)",
    auroraB: "rgba(168, 85, 247, 0.22)",
    mountainFar: "#0a0e2b",
    mountainNear: "#141b45",
    platformBody: "#1a204a",
    platformRim: "#67e8f9",
    snowCap: "#bae6fd",
  },
  river: {
    skyTop: "#07142e",
    skyMid: "#102b5c",
    skyBot: "#1e4b85",
    auroraA: "rgba(56, 189, 248, 0.25)",
    auroraB: "rgba(125, 211, 252, 0.18)",
    mountainFar: "#0c2044",
    mountainNear: "#133264",
    platformBody: "#17325e",
    platformRim: "#22d3ee",
    snowCap: "#f0f9ff",
  },
  fortress: {
    skyTop: "#050614",
    skyMid: "#111233",
    skyBot: "#1d1a4b",
    auroraA: "rgba(139, 92, 246, 0.28)",
    auroraB: "rgba(34, 211, 238, 0.18)",
    mountainFar: "#0c0d26",
    mountainNear: "#16173d",
    platformBody: "#1e1e48",
    platformRim: "#a78bfa",
    snowCap: "#dbeafe",
  },
  aurora: {
    skyTop: "#040d24",
    skyMid: "#0c234d",
    skyBot: "#18336e",
    auroraA: "rgba(34, 211, 238, 0.34)",
    auroraB: "rgba(167, 139, 250, 0.3)",
    mountainFar: "#0a1938",
    mountainNear: "#112a59",
    platformBody: "#183264",
    platformRim: "#67e8f9",
    snowCap: "#f0f9ff",
  },
  castle: {
    skyTop: "#040512",
    skyMid: "#121038",
    skyBot: "#241759",
    auroraA: "rgba(56, 189, 248, 0.28)",
    auroraB: "rgba(192, 132, 252, 0.34)",
    mountainFar: "#0c0a26",
    mountainNear: "#181442",
    platformBody: "#211c52",
    platformRim: "#38bdf8",
    snowCap: "#e0f2fe",
  },
};

/**
 * Procedural 2D Canvas renderer for Frostbound – The Frozen Kingdom.
 */
export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.time = 0;
  }

  render(state) {
    const {
      level,
      player,
      ice,
      world,
      particles,
      cameraX,
      shakeOffset,
      dt,
    } = state;

    this.time += dt;
    const ctx = this.ctx;
    const W = PHYSICS.VIEWPORT_WIDTH;
    const H = PHYSICS.VIEWPORT_HEIGHT;
    const palette = THEME_PALETTES[level.theme] || THEME_PALETTES.forest;

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    // 1. Sky & Parallax Background
    this.drawBackground(ctx, W, H, palette, level.theme, cameraX);

    // Camera transform + subtle screen shake
    ctx.save();
    ctx.translate(-Math.round(cameraX) + shakeOffset.x, shakeOffset.y);

    // 2. World Signposts (Tutorial prompts)
    if (level.signs) {
      this.drawSigns(ctx, level.signs);
    }

    // 3. Waterfalls & Water Surfaces (behind/around platforms)
    const targetZone = ice.findTargetZone(player);
    this.drawWaterAndIce(ctx, ice, targetZone);

    // 4. Static Platforms, Moving Platforms, Disappearing Bridges, Timed Gates
    this.drawPlatforms(ctx, level.platforms || [], palette);
    this.drawMovingPlatforms(ctx, world.movingPlatforms, palette);
    this.drawDisappearingBridges(ctx, world.disappearingBridges);
    this.drawTimedGates(ctx, world.timedGates);

    // 5. Checkpoints & Portal
    this.drawCheckpoints(ctx, world.checkpoints);
    if (world.portal) {
      this.drawPortal(ctx, world.portal);
    }

    // 6. Crystals
    this.drawCrystals(ctx, world.crystals);

    // 7. Enemies, Falling Hazards, & Boss
    this.drawEnemies(ctx, world.enemies);
    this.drawFallingHazards(ctx, world.fallingHazards);
    if (world.boss) {
      this.drawBoss(ctx, world.boss, ice);
    }

    // 8. Player
    this.drawPlayer(ctx, player);

    // 9. World Particles
    this.drawParticles(ctx, particles.particles);

    ctx.restore();

    // 10. Foreground Snowfall & Vignette
    this.drawSnowfall(ctx, particles.snowflakes);
    this.drawVignette(ctx, W, H, ice.insufficientTimer);

    ctx.restore();
  }

  drawBackground(ctx, W, H, palette, theme, cameraX) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, palette.skyTop);
    grad.addColorStop(0.55, palette.skyMid);
    grad.addColorStop(1, palette.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Stars
    ctx.fillStyle = "rgba(224, 242, 254, 0.7)";
    for (let i = 0; i < 48; i++) {
      const sx = ((i * 197 + 41) % W) - ((cameraX * 0.04) % W);
      const x = sx < 0 ? sx + W : sx;
      const sy = (i * 89 + 23) % (H * 0.55);
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(this.time * 1.4 + i));
      ctx.globalAlpha = twinkle * 0.75;
      ctx.fillRect(x, sy, i % 4 === 0 ? 2.5 : 1.5, i % 4 === 0 ? 2.5 : 1.5);
    }
    ctx.globalAlpha = 1;

    // Moon / Arcane Halo
    if (theme !== "cave") {
      const moonX = W * 0.8 - cameraX * 0.03;
      const moonY = 115;
      const moonGlow = ctx.createRadialGradient(moonX, moonY, 16, moonX, moonY, 130);
      moonGlow.addColorStop(0, "rgba(224, 242, 254, 0.92)");
      moonGlow.addColorStop(0.28, "rgba(125, 211, 252, 0.35)");
      moonGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = moonGlow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 130, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f0f9ff";
      ctx.beginPath();
      ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
      ctx.fill();
    }

    // Animated Aurora Ribbons
    for (let band = 0; band < 2; band++) {
      ctx.beginPath();
      const baseY = 130 + band * 68;
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= W; x += 40) {
        const y =
          baseY +
          Math.sin(x * 0.008 + this.time * (0.7 + band * 0.3) + cameraX * 0.001) * 26 +
          Math.cos(x * 0.015 - this.time * 0.5) * 14;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, baseY + 110);
      ctx.lineTo(0, baseY + 110);
      ctx.closePath();
      const aGrad = ctx.createLinearGradient(0, baseY - 30, 0, baseY + 110);
      aGrad.addColorStop(0, band === 0 ? palette.auroraA : palette.auroraB);
      aGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aGrad;
      ctx.fill();
    }

    // Far Mountain Range
    this.drawMountainLayer(ctx, W, H, cameraX * 0.14, 420, 180, palette.mountainFar, false);
    // Near Mountain Range / Cave Formations / Castle Spires
    if (theme === "cave") {
      this.drawCaveStalactites(ctx, W, cameraX * 0.25, palette.mountainNear);
    } else if (theme === "fortress" || theme === "castle") {
      this.drawFortressSilhouettes(ctx, W, H, cameraX * 0.22, palette.mountainNear);
    } else {
      this.drawMountainLayer(ctx, W, H, cameraX * 0.26, 485, 130, palette.mountainNear, true);
    }
  }

  drawMountainLayer(ctx, W, H, offset, baseY, peakHeight, color, snowTips) {
    const step = 160;
    const shift = offset % step;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-step, H);
    for (let x = -step; x <= W + step * 2; x += step) {
      const idx = Math.floor((x + offset) / step);
      const h = peakHeight * (0.55 + 0.45 * Math.abs(Math.sin(idx * 1.73 + 0.5)));
      ctx.lineTo(x - shift + step * 0.5, baseY - h);
      ctx.lineTo(x - shift + step, baseY + 25);
    }
    ctx.lineTo(W + step, H);
    ctx.closePath();
    ctx.fill();

    if (snowTips) {
      ctx.fillStyle = "rgba(224, 242, 254, 0.14)";
      for (let x = -step; x <= W + step * 2; x += step) {
        const idx = Math.floor((x + offset) / step);
        const h = peakHeight * (0.55 + 0.45 * Math.abs(Math.sin(idx * 1.73 + 0.5)));
        const px = x - shift + step * 0.5;
        const py = baseY - h;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - 28, py + 34);
        ctx.lineTo(px + 28, py + 34);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  drawCaveStalactites(ctx, W, offset, color) {
    const step = 110;
    const shift = offset % step;
    ctx.fillStyle = color;
    for (let x = -step; x <= W + step * 2; x += step) {
      const idx = Math.floor((x + offset) / step);
      const len = 75 + ((idx * 53) % 90);
      const drawX = x - shift;
      ctx.beginPath();
      ctx.moveTo(drawX, 0);
      ctx.lineTo(drawX + step * 0.5, len);
      ctx.lineTo(drawX + step, 0);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawFortressSilhouettes(ctx, W, H, offset, color) {
    const step = 220;
    const shift = offset % step;
    ctx.fillStyle = color;
    for (let x = -step; x <= W + step * 2; x += step) {
      const idx = Math.floor((x + offset) / step);
      const drawX = x - shift;
      const towerH = 210 + ((idx * 47) % 110);
      ctx.fillRect(drawX + 30, H - towerH, 54, towerH);
      ctx.beginPath();
      ctx.moveTo(drawX + 24, H - towerH);
      ctx.lineTo(drawX + 57, H - towerH - 52);
      ctx.lineTo(drawX + 90, H - towerH);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawSigns(ctx, signs) {
    for (const s of signs) {
      ctx.save();
      ctx.fillStyle = "rgba(8, 20, 48, 0.84)";
      ctx.strokeStyle = "rgba(103, 232, 249, 0.55)";
      ctx.lineWidth = 1.5;
      const boxW = s.w ?? 230;
      const boxH = s.h ?? 58;
      this.roundRect(ctx, s.x, s.y, boxW, boxH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#67e8f9";
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(s.title, s.x + boxW * 0.5, s.y + 21);

      ctx.fillStyle = "#e0f2fe";
      ctx.font = "12px Segoe UI, sans-serif";
      ctx.fillText(s.text, s.x + boxW * 0.5, s.y + 41);
      ctx.restore();
    }
  }

  drawPlatforms(ctx, platforms, palette) {
    for (const p of platforms) {
      ctx.save();
      const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
      grad.addColorStop(0, palette.platformBody);
      grad.addColorStop(1, "#070f24");
      ctx.fillStyle = grad;
      this.roundRect(ctx, p.x, p.y, p.w, p.h, 6);
      ctx.fill();

      // Crystal underside rim
      ctx.strokeStyle = palette.platformRim;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Snow cap
      ctx.fillStyle = palette.snowCap;
      this.roundRect(ctx, p.x, p.y, p.w, Math.min(9, p.h * 0.45), 5);
      ctx.fill();

      // Subtle glowing top line
      ctx.fillStyle = "rgba(103, 232, 249, 0.55)";
      ctx.fillRect(p.x + 4, p.y + 8, Math.max(0, p.w - 8), 2);
      ctx.restore();
    }
  }

  drawMovingPlatforms(ctx, platforms, palette) {
    for (const mp of platforms) {
      ctx.save();
      ctx.shadowColor = "rgba(34, 211, 238, 0.55)";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#1d3b72";
      this.roundRect(ctx, mp.x, mp.y, mp.w, mp.h, 8);
      ctx.fill();

      ctx.strokeStyle = "#67e8f9";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = palette.snowCap;
      this.roundRect(ctx, mp.x + 2, mp.y, mp.w - 4, 6, 4);
      ctx.fill();

      // Arcane rune core
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(mp.x + mp.w * 0.5, mp.y + mp.h * 0.55, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawDisappearingBridges(ctx, bridges) {
    for (const db of bridges) {
      if (db.state === "gone") {
        ctx.save();
        ctx.strokeStyle = "rgba(125, 211, 252, 0.25)";
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(db.x, db.y, db.w, db.h);
        ctx.restore();
        continue;
      }

      const jitterX = db.state === "shaking" ? (Math.random() - 0.5) * 4 : 0;
      const jitterY = db.state === "shaking" ? (Math.random() - 0.5) * 3 : 0;
      ctx.save();
      ctx.fillStyle = db.state === "shaking" ? "rgba(167, 139, 250, 0.8)" : "rgba(56, 189, 248, 0.78)";
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, db.x + jitterX, db.y + jitterY, db.w, db.h, 5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  drawTimedGates(ctx, gates) {
    for (const g of gates) {
      ctx.save();
      if (g.disabled) {
        ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
        ctx.setLineDash([4, 6]);
        ctx.strokeRect(g.x, g.y, g.w, g.h);
      } else {
        ctx.shadowColor = "rgba(139, 92, 246, 0.7)";
        ctx.shadowBlur = 14;
        ctx.fillStyle = "rgba(91, 33, 182, 0.85)";
        ctx.strokeStyle = "#c4b5fd";
        ctx.lineWidth = 2;
        this.roundRect(ctx, g.x, g.y, g.w, g.h, 4);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawWaterAndIce(ctx, ice, targetZone) {
    for (const zone of ice.zones) {
      if (zone.isWaterfall) {
        this.drawWaterfallZone(ctx, zone, targetZone === zone);
      } else {
        this.drawWaterPool(ctx, zone, ice.waveTime, targetZone === zone);
      }
    }
  }

  drawWaterPool(ctx, zone, waveTime, isTargeted) {
    ctx.save();
    // Deep water fill
    const wGrad = ctx.createLinearGradient(zone.x, zone.y, zone.x, zone.y + zone.h);
    wGrad.addColorStop(0, "rgba(14, 165, 233, 0.72)");
    wGrad.addColorStop(0.5, "rgba(3, 105, 161, 0.84)");
    wGrad.addColorStop(1, "rgba(12, 30, 68, 0.94)");
    ctx.fillStyle = wGrad;
    ctx.fillRect(zone.x, zone.y, zone.w, zone.h);

    if (!zone.frozen) {
      // Animated surface ripples
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = zone.x; x <= zone.x + zone.w; x += 12) {
        const wy = zone.y + 3 + Math.sin(x * 0.08 + waveTime * 4.5) * 3;
        if (x === zone.x) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();

      // Target glow prompt
      if (isTargeted) {
        ctx.strokeStyle = "#67e8f9";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(zone.x - 2, zone.y - 2, zone.w + 4, 30);
        ctx.setLineDash([]);

        ctx.fillStyle = "rgba(6, 18, 42, 0.86)";
        this.roundRect(ctx, zone.x + zone.w * 0.5 - 48, zone.y - 32, 96, 22, 8);
        ctx.fill();
        ctx.fillStyle = "#67e8f9";
        ctx.font = "bold 11px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("[F] FREEZE", zone.x + zone.w * 0.5, zone.y - 17);
      }
    } else {
      // Frozen solid ice bridge on top of water!
      const ratio = Math.max(0, zone.timer / zone.maxTimer);
      const isCracking = ratio <= 0.35;
      const bridgeH = Math.min(26, zone.h);

      ctx.shadowColor = isCracking ? "rgba(251, 113, 133, 0.65)" : "rgba(34, 211, 238, 0.75)";
      ctx.shadowBlur = 16;

      const iceGrad = ctx.createLinearGradient(zone.x, zone.y, zone.x, zone.y + bridgeH);
      iceGrad.addColorStop(0, "#e0f2fe");
      iceGrad.addColorStop(0.45, "#67e8f9");
      iceGrad.addColorStop(1, "#0284c7");
      ctx.fillStyle = iceGrad;
      this.roundRect(ctx, zone.x, zone.y, zone.w, bridgeH, 5);
      ctx.fill();

      // Freeze flash overlay
      if (zone.freezeAnim > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${zone.freezeAnim * 0.65})`;
        this.roundRect(ctx, zone.x, zone.y, zone.w, bridgeH, 5);
        ctx.fill();
      }

      // Dynamic crack lines when melting
      if (isCracking) {
        ctx.strokeStyle = `rgba(12, 24, 54, ${0.45 + zone.meltFlash * 0.5})`;
        ctx.lineWidth = 2;
        const segments = Math.max(2, Math.floor(zone.w / 45));
        for (let i = 1; i <= segments; i++) {
          const cx = zone.x + (zone.w * i) / (segments + 1);
          ctx.beginPath();
          ctx.moveTo(cx, zone.y + 2);
          ctx.lineTo(cx - 6, zone.y + bridgeH * 0.5);
          ctx.lineTo(cx + 5, zone.y + bridgeH - 2);
          ctx.stroke();
        }
      }

      // In-world ice-duration bar
      const barW = Math.min(86, zone.w - 8);
      const barX = zone.x + (zone.w - barW) * 0.5;
      const barY = zone.y - 12;
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(6, 12, 28, 0.85)";
      this.roundRect(ctx, barX, barY, barW, 6, 3);
      ctx.fill();
      ctx.fillStyle = isCracking ? "#fb7185" : "#67e8f9";
      this.roundRect(ctx, barX + 1, barY + 1, Math.max(0, (barW - 2) * ratio), 4, 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawWaterfallZone(ctx, zone, isTargeted) {
    ctx.save();
    const grad = ctx.createLinearGradient(zone.x, zone.y, zone.x + zone.w, zone.y);
    grad.addColorStop(0, "rgba(14, 165, 233, 0.25)");
    grad.addColorStop(0.5, zone.frozen ? "rgba(186, 230, 253, 0.72)" : "rgba(56, 189, 248, 0.62)");
    grad.addColorStop(1, "rgba(14, 165, 233, 0.25)");
    ctx.fillStyle = grad;
    ctx.fillRect(zone.x, zone.y, zone.w, zone.h);

    if (!zone.frozen) {
      // Cascading water streaks
      ctx.strokeStyle = "rgba(224, 242, 254, 0.55)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const sx = zone.x + ((i + 0.5) * zone.w) / 4;
        const offset = (this.time * 160 + i * 35) % 40;
        ctx.beginPath();
        for (let y = zone.y + offset; y < zone.y + zone.h - 14; y += 40) {
          ctx.moveTo(sx, y);
          ctx.lineTo(sx, Math.min(zone.y + zone.h, y + 20));
        }
        ctx.stroke();
      }
      if (isTargeted) {
        ctx.strokeStyle = "#67e8f9";
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 2;
        ctx.strokeRect(zone.x - 3, zone.y, zone.w + 6, zone.h);
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(6, 18, 42, 0.88)";
        this.roundRect(ctx, zone.x + zone.w * 0.5 - 52, zone.y - 26, 104, 20, 7);
        ctx.fill();
        ctx.fillStyle = "#67e8f9";
        ctx.font = "bold 11px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("[F] FREEZE FALLS", zone.x + zone.w * 0.5, zone.y - 12);
      }
    } else {
      const ratio = Math.max(0, zone.timer / zone.maxTimer);
      const isCracking = ratio <= 0.35;
      const ledges = zone.ledges || (() => {
        const arr = [];
        for (let sy = zone.y + 24; sy < zone.y + zone.h - 16; sy += 62) {
          arr.push({ x: zone.x - 6, y: sy, w: zone.w + 12, h: 18 });
        }
        return arr;
      })();

      for (const l of ledges) {
        ctx.shadowColor = isCracking ? "rgba(251, 113, 133, 0.7)" : "rgba(34, 211, 238, 0.8)";
        ctx.shadowBlur = 12;
        ctx.fillStyle = isCracking ? "#bae6fd" : "#e0f2fe";
        this.roundRect(ctx, l.x, l.y, l.w, l.h ?? 18, 5);
        ctx.fill();
        ctx.strokeStyle = isCracking ? "#fb7185" : "#22d3ee";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawCrystals(ctx, crystals) {
    for (const c of crystals) {
      if (c.collected) continue;
      const bob = Math.sin(this.time * 3.2 + c.phase) * 5;
      const cx = c.x + c.w * 0.5;
      const cy = c.y + c.h * 0.5 + bob;

      ctx.save();
      ctx.shadowColor = c.bonus ? "rgba(192, 132, 252, 0.9)" : "rgba(34, 211, 238, 0.9)";
      ctx.shadowBlur = 16;

      ctx.fillStyle = c.bonus ? "#c084fc" : "#22d3ee";
      ctx.beginPath();
      ctx.moveTo(cx, cy - 14);
      ctx.lineTo(cx + 10, cy);
      ctx.lineTo(cx, cy + 14);
      ctx.lineTo(cx - 10, cy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#f0f9ff";
      ctx.beginPath();
      ctx.moveTo(cx, cy - 9);
      ctx.lineTo(cx + 4, cy - 1);
      ctx.lineTo(cx, cy + 6);
      ctx.lineTo(cx - 4, cy - 1);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  drawCheckpoints(ctx, checkpoints) {
    for (const cp of checkpoints) {
      ctx.save();
      const cx = cp.x + cp.w * 0.5;
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = cp.activated ? "#67e8f9" : "#475569";
      ctx.lineWidth = 2;

      // Arcane Obelisk
      ctx.beginPath();
      ctx.moveTo(cx, cp.y);
      ctx.lineTo(cx + 12, cp.y + 14);
      ctx.lineTo(cx + 10, cp.y + cp.h);
      ctx.lineTo(cx - 10, cp.y + cp.h);
      ctx.lineTo(cx - 12, cp.y + 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (cp.activated) {
        ctx.shadowColor = "rgba(34, 211, 238, 0.95)";
        ctx.shadowBlur = 16;
        ctx.fillStyle = "#22d3ee";
        ctx.beginPath();
        ctx.arc(cx, cp.y + 20, 5 + Math.sin(this.time * 4) * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawPortal(ctx, portal) {
    ctx.save();
    const cx = portal.x + portal.w * 0.5;
    const cy = portal.y + portal.h * 0.5;
    const locked = Boolean(portal.locked);

    ctx.shadowColor = locked ? "rgba(148, 163, 184, 0.4)" : "rgba(56, 189, 248, 0.95)";
    ctx.shadowBlur = locked ? 8 : 26;

    // Outer arcane ring
    ctx.strokeStyle = locked ? "#64748b" : "#67e8f9";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, portal.w * 0.48, portal.h * 0.48, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Inner swirling vortex
    const vGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, portal.w * 0.48);
    if (locked) {
      vGrad.addColorStop(0, "rgba(71, 85, 105, 0.6)");
      vGrad.addColorStop(1, "rgba(15, 23, 42, 0.8)");
    } else {
      vGrad.addColorStop(0, "#ffffff");
      vGrad.addColorStop(0.35, "#38bdf8");
      vGrad.addColorStop(0.75, "#7c3aed");
      vGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
    }
    ctx.fillStyle = vGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, portal.w * 0.42, portal.h * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!locked) {
      for (let i = 0; i < 4; i++) {
        const a = this.time * 2.5 + (Math.PI * 2 * i) / 4;
        const rx = cx + Math.cos(a) * (portal.w * 0.46);
        const ry = cy + Math.sin(a) * (portal.h * 0.46);
        ctx.fillStyle = "#e0f2fe";
        ctx.beginPath();
        ctx.arc(rx, ry, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawEnemies(ctx, enemies) {
    for (const e of enemies) {
      ctx.save();
      if (e.type === "blocker-vertical") {
        ctx.shadowColor = "rgba(167, 139, 250, 0.7)";
        ctx.shadowBlur = 12;
        ctx.fillStyle = "#312e81";
        ctx.strokeStyle = "#a78bfa";
        ctx.lineWidth = 2;
        this.roundRect(ctx, e.x, e.y, e.w, e.h, 6);
        ctx.fill();
        ctx.stroke();

        // Spikes
        ctx.fillStyle = "#c4b5fd";
        ctx.beginPath();
        ctx.arc(e.x + e.w * 0.5, e.y + e.h * 0.5, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === "bat") {
        const cx = e.x + e.w * 0.5;
        const cy = e.y + e.h * 0.5;
        const flap = Math.sin(this.time * 12 + e.phase) * 7;
        ctx.fillStyle = "#7c3aed";
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx - 18, cy - 8 + flap);
        ctx.lineTo(cx - 8, cy + 8);
        ctx.lineTo(cx + 8, cy + 8);
        ctx.lineTo(cx + 18, cy - 8 + flap);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#67e8f9";
        ctx.fillRect(cx - 5, cy - 3, 3, 3);
        ctx.fillRect(cx + 2, cy - 3, 3, 3);
      } else {
        // Frost Sentinel patrol enemy
        ctx.shadowColor = "rgba(251, 113, 133, 0.55)";
        ctx.shadowBlur = 10;
        ctx.fillStyle = "#1e1b4b";
        ctx.strokeStyle = "#fb7185";
        ctx.lineWidth = 2;
        this.roundRect(ctx, e.x, e.y, e.w, e.h, 8);
        ctx.fill();
        ctx.stroke();

        // Glowing eyes
        const eyeOffset = e.dir >= 0 ? 5 : -5;
        ctx.fillStyle = "#fda4af";
        ctx.fillRect(e.x + e.w * 0.5 + eyeOffset - 4, e.y + 10, 4, 4);
        ctx.fillRect(e.x + e.w * 0.5 + eyeOffset + 2, e.y + 10, 4, 4);
      }
      ctx.restore();
    }
  }

  drawFallingHazards(ctx, hazards) {
    for (const fh of hazards) {
      if (fh.state === "cooldown") continue;
      const shake = fh.state === "warning" ? Math.sin(this.time * 45) * 2.5 : 0;
      ctx.save();
      ctx.shadowColor = "rgba(56, 189, 248, 0.65)";
      ctx.shadowBlur = 10;
      ctx.fillStyle = fh.isBlock ? "#38bdf8" : "#bae6fd";
      if (fh.isBlock) {
        this.roundRect(ctx, fh.x + shake, fh.y, fh.w, fh.h, 5);
        ctx.fill();
        ctx.strokeStyle = "#f0f9ff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else {
        // Icicle
        ctx.beginPath();
        ctx.moveTo(fh.x + shake, fh.y);
        ctx.lineTo(fh.x + fh.w + shake, fh.y);
        ctx.lineTo(fh.x + fh.w * 0.5 + shake, fh.y + fh.h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawBoss(ctx, boss, ice) {
    if (boss.state === "defeated") return;
    ctx.save();

    // Draw Conduit Rune Seal Weak Point + Tether to Active Conduit
    if (boss.sealObj) {
      const s = boss.sealObj;
      const conduit = ice.zones.find((z) => z.id === boss.currentTargetZoneId);
      if (conduit) {
        ctx.save();
        ctx.strokeStyle = s.active ? "rgba(34, 211, 238, 0.85)" : "rgba(167, 139, 250, 0.35)";
        ctx.lineWidth = s.active ? 3 : 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(conduit.x + conduit.w * 0.5, conduit.y + 8);
        ctx.lineTo(s.x + s.w * 0.5, s.y + s.h * 0.5);
        ctx.stroke();
        ctx.restore();
      }
      const pulse = 0.65 + 0.35 * Math.sin(this.time * 6);
      ctx.save();
      ctx.shadowColor = s.active ? "rgba(34, 211, 238, 1)" : "rgba(167, 139, 250, 0.6)";
      ctx.shadowBlur = s.active ? 22 : 10;
      ctx.strokeStyle = s.active ? "#67e8f9" : "#a78bfa";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.x + s.w * 0.5, s.y + s.h * 0.5, 18, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = s.active ? `rgba(103, 232, 249, ${pulse})` : "rgba(139, 92, 246, 0.28)";
      ctx.beginPath();
      ctx.arc(s.x + s.w * 0.5, s.y + s.h * 0.5, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#e0f2fe";
      ctx.font = "bold 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        s.active ? "STRIKE RUNE!" : "FREEZE CONDUIT BELOW",
        s.x + s.w * 0.5,
        s.y - 10
      );
      ctx.restore();
    }

    // Draw Boss Body
    const cx = boss.x + boss.w * 0.5;
    const cy = boss.y + boss.h * 0.5;
    ctx.shadowColor = boss.hurtFlash > 0 ? "#ffffff" : "rgba(139, 92, 246, 0.85)";
    ctx.shadowBlur = 24;

    ctx.fillStyle = boss.hurtFlash > 0 ? "#e0f2fe" : "#1e1b4b";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, boss.y);
    ctx.lineTo(boss.x + boss.w, cy - 8);
    ctx.lineTo(boss.x + boss.w * 0.8, boss.y + boss.h);
    ctx.lineTo(boss.x + boss.w * 0.2, boss.y + boss.h);
    ctx.lineTo(boss.x, cy - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crown & Core Eye
    ctx.fillStyle = "#67e8f9";
    ctx.beginPath();
    ctx.arc(cx, cy - 4, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(cx + boss.dir * 3, cy - 4, 5, 0, Math.PI * 2);
    ctx.fill();

    // Arcane Frost Barrier Ring around Boss
    ctx.strokeStyle = boss.sealObj?.active
      ? "rgba(251, 113, 133, 0.75)"
      : "rgba(56, 189, 248, 0.45)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, boss.w * 0.64, this.time * 1.4, this.time * 1.4 + Math.PI * 1.35);
    ctx.stroke();

    // Projectiles
    for (const p of boss.projectiles) {
      ctx.shadowColor = "rgba(34, 211, 238, 0.9)";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#67e8f9";
      ctx.beginPath();
      ctx.arc(p.x + p.w * 0.5, p.y + p.h * 0.5, p.w * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawPlayer(ctx, player) {
    if (player.dead) return;
    if (player.invincibleTimer > 0 && Math.floor(player.invincibleTimer * 16) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.55;
    } else {
      ctx.save();
    }

    const cx = player.x + player.w * 0.5;
    const bottom = player.y + player.h;
    const dir = player.facing;
    const stride = player.animState === "run" ? Math.sin(player.animTime * 15) * 6 : 0;
    const bob = player.animState === "idle" ? Math.sin(player.animTime * 4) * 1.5 : 0;

    // Frost aura when casting
    if (player.castTimer > 0) {
      ctx.strokeStyle = "rgba(103, 232, 249, 0.85)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, player.y + player.h * 0.5, 28 + (0.28 - player.castTimer) * 45, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Flowing Cloak / Scarf
    ctx.fillStyle = "#0284c7";
    ctx.beginPath();
    ctx.moveTo(cx, player.y + 14 + bob);
    ctx.lineTo(cx - dir * (16 + Math.abs(player.vx) * 0.03), bottom - 8 + Math.sin(player.animTime * 10) * 3);
    ctx.lineTo(cx - dir * 4, bottom - 4);
    ctx.closePath();
    ctx.fill();

    // Boots / Legs
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 4, bottom - 13);
    ctx.lineTo(cx - 5 - stride, bottom - 1);
    ctx.moveTo(cx + 4, bottom - 13);
    ctx.lineTo(cx + 5 + stride, bottom - 1);
    ctx.stroke();

    // Tunic Body
    ctx.fillStyle = "#1e3a8a";
    this.roundRect(ctx, player.x + 5, player.y + 15 + bob, player.w - 10, 20, 6);
    ctx.fill();

    // Hood / Head
    ctx.fillStyle = "#bae6fd";
    ctx.beginPath();
    ctx.arc(cx, player.y + 10 + bob, 9.5, 0, Math.PI * 2);
    ctx.fill();

    // Frost Crown / Hood Rim
    ctx.fillStyle = "#0369a1";
    ctx.beginPath();
    ctx.arc(cx - dir * 2, player.y + 9 + bob, 10, Math.PI * 0.8, Math.PI * 2.15);
    ctx.fill();

    // Glowing Eye
    ctx.fillStyle = "#22d3ee";
    ctx.fillRect(cx + dir * 4, player.y + 8 + bob, 3.5, 3.5);

    // Crystal Staff
    const staffX = cx + dir * 13;
    ctx.strokeStyle = "#7dd3fc";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(staffX, bottom - 6);
    ctx.lineTo(staffX + dir * 3, player.y + 8 + bob);
    ctx.stroke();

    ctx.shadowColor = "rgba(34, 211, 238, 0.95)";
    ctx.shadowBlur = 12;
    ctx.fillStyle = player.castTimer > 0 ? "#ffffff" : "#67e8f9";
    ctx.beginPath();
    ctx.arc(staffX + dir * 3, player.y + 6 + bob, player.castTimer > 0 ? 5.5 : 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawParticles(ctx, particles) {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.fillStyle = p.color;
      if (p.shape === "diamond") {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - p.size);
        ctx.lineTo(p.x + p.size, p.y);
        ctx.lineTo(p.x, p.y + p.size);
        ctx.lineTo(p.x - p.size, p.y);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === "shard") {
        ctx.fillRect(p.x, p.y, p.size, p.size * 1.6);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawSnowfall(ctx, snowflakes) {
    ctx.save();
    ctx.fillStyle = "#f0f9ff";
    for (const s of snowflakes) {
      ctx.globalAlpha = s.alpha;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawVignette(ctx, W, H, lowEnergyFlash) {
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.3, W * 0.5, H * 0.5, W * 0.75);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(
      1,
      lowEnergyFlash > 0 ? "rgba(244, 63, 94, 0.25)" : "rgba(3, 6, 18, 0.42)"
    );
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }
}
