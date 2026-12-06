/**
 * Level 3 – The Frozen River
 * Surrounded by snowy mountains, featuring rushing rapids, moving ice rafts,
 * falling icicles, and hidden mountain-shelf crystals.
 */
export const level3 = {
  id: 3,
  name: "Level 3 – The Frozen River",
  theme: "river",
  width: 2600,
  defaultIceDuration: 3.8,
  spawn: { x: 60, y: 505 },
  platforms: [
    { x: 0, y: 555, w: 220, h: 165 },
    { x: 650, y: 515, w: 120, h: 205 },
    { x: 590, y: 395, w: 95, h: 20, oneWay: true },
    { x: 980, y: 520, w: 80, h: 200 },
    { x: 1280, y: 510, w: 125, h: 210 },
    { x: 1670, y: 335, w: 110, h: 20, oneWay: true },
    { x: 1860, y: 485, w: 130, h: 235 },
    { x: 2200, y: 505, w: 85, h: 215 },
    { x: 2430, y: 475, w: 170, h: 245 },
  ],
  waterZones: [
    { id: "l3-river-1", x: 220, y: 575, w: 230, h: 145, freezeDuration: 4.0, energyCost: 30 },
    { id: "l3-river-2a", x: 770, y: 565, w: 210, h: 155, freezeDuration: 3.8, energyCost: 30 },
    { id: "l3-river-2b", x: 1060, y: 565, w: 220, h: 155, freezeDuration: 3.8, energyCost: 30 },
    { id: "l3-river-3", x: 1990, y: 560, w: 210, h: 160, freezeDuration: 3.6, energyCost: 30 },
    { id: "l3-river-4", x: 2285, y: 555, w: 145, h: 165, freezeDuration: 3.5, energyCost: 28 },
  ],
  movingPlatforms: [
    { x: 480, y: 515, w: 105, h: 20, rangeX: 50, speed: 1.5, phase: 0 },
    { x: 1455, y: 475, w: 100, h: 20, rangeX: 40, rangeY: 32, speed: 1.65, phase: 0.4 },
    { x: 1680, y: 455, w: 100, h: 20, rangeX: 52, speed: 1.85, phase: 1.7 },
  ],
  fallingHazards: [
    { x: 325, y: 120, w: 26, h: 44, triggerDist: 120, fallSpeed: 390, maxY: 575, warningTime: 0.5 },
    { x: 865, y: 125, w: 26, h: 44, triggerDist: 120, fallSpeed: 400, maxY: 565, warningTime: 0.45 },
    { x: 1160, y: 125, w: 26, h: 44, triggerDist: 120, fallSpeed: 410, maxY: 565, warningTime: 0.45 },
    { x: 2085, y: 120, w: 28, h: 48, triggerDist: 125, fallSpeed: 420, maxY: 560, warningTime: 0.42 },
  ],
  enemies: [],
  crystals: [
    { x: 325, y: 530 },
    { x: 625, y: 348, bonus: true },
    { x: 865, y: 518 },
    { x: 1160, y: 518 },
    { x: 1500, y: 420 },
    { x: 1712, y: 290, bonus: true },
    { x: 2085, y: 510 },
    { x: 2345, y: 508 },
  ],
  checkpoints: [
    { id: "l3-cp-1", x: 1004, y: 468 },
    { id: "l3-cp-2", x: 1905, y: 433 },
  ],
  portal: { x: 2495, y: 405, w: 54, h: 70 },
  signs: [
    {
      x: 30,
      y: 375,
      w: 225,
      h: 56,
      title: "THE FROZEN RIVER",
      text: "Watch for falling icicles above the rapids!",
    },
  ],
};
