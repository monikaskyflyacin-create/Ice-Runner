/**
 * Level 1 – Frozen Beginnings
 * Single-screen training realm in a peaceful frozen forest.
 */
export const level1 = {
  id: 1,
  name: "Level 1 – Frozen Beginnings",
  theme: "forest",
  width: 1280,
  defaultIceDuration: 7.5,
  spawn: { x: 75, y: 510 },
  platforms: [
    // Starting forest snow bank
    { x: 0, y: 560, w: 345, h: 160 },
    // Gentle jump training ledge
    { x: 365, y: 505, w: 150, h: 215 },
    // Far shore after water basin
    { x: 785, y: 525, w: 230, h: 195 },
    // Portal sanctuary cliff
    { x: 1035, y: 475, w: 245, h: 245 },
  ],
  waterZones: [
    {
      id: "l1-pond",
      x: 515,
      y: 555,
      w: 270,
      h: 165,
      freezeDuration: 7.5,
      energyCost: 25,
    },
  ],
  crystals: [
    { x: 255, y: 515 },
    { x: 428, y: 458 },
    { x: 638, y: 512 },
    { x: 900, y: 480 },
  ],
  checkpoints: [],
  enemies: [],
  movingPlatforms: [],
  fallingHazards: [],
  portal: { x: 1140, y: 405, w: 54, h: 70 },
  signs: [
    {
      x: 40,
      y: 365,
      w: 250,
      h: 58,
      title: "1. MOVEMENT",
      text: "Press [A / D] or [◀ / ▶] to move",
    },
    {
      x: 295,
      y: 300,
      w: 230,
      h: 58,
      title: "2. JUMPING",
      text: "Press [SPACE] to leap across ledges",
    },
    {
      x: 540,
      y: 345,
      w: 250,
      h: 58,
      title: "3. FROST MAGIC",
      text: "Press [F] near water to freeze an ice bridge!",
    },
    {
      x: 985,
      y: 315,
      w: 250,
      h: 58,
      title: "4. EXIT PORTAL",
      text: "Enter the portal • [R] Restart • [ESC] Pause",
    },
  ],
};
