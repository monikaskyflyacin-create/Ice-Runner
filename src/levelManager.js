/**
 * Manages level registry, unlock progression, best scores/times, and settings in localStorage.
 */
const STORAGE_KEY = "frostbound_save_v1";

export const LEVEL_CATALOG = [
  {
    id: 1,
    name: "Level 1 – Frozen Beginnings",
    shortName: "Frozen Beginnings",
    difficulty: "Easy",
    diffClass: "",
    description: "A peaceful frozen forest. Learn movement, jumping, and your frost bridge magic.",
  },
  {
    id: 2,
    name: "Level 2 – Crystal Caves",
    shortName: "Crystal Caves",
    difficulty: "Medium",
    diffClass: "",
    description: "A glowing underground ice cavern guarded by moving crystal blockers.",
  },
  {
    id: 3,
    name: "Level 3 – The Frozen River",
    shortName: "The Frozen River",
    difficulty: "Medium-Hard",
    diffClass: "hard",
    description: "Cross rushing icy rapids with temporary bridges, moving rafts, and falling icicles.",
  },
  {
    id: 4,
    name: "Level 4 – Shadow Ice Fortress",
    shortName: "Shadow Ice Fortress",
    difficulty: "Hard",
    diffClass: "hard",
    description: "Navigate crumbling frost bridges, timed arcane gates, and patrolling sentinels.",
  },
  {
    id: 5,
    name: "Level 5 – The Aurora Peak",
    shortName: "The Aurora Peak",
    difficulty: "Very Hard",
    diffClass: "hard",
    description: "Ascend high-altitude cliffs by freezing cascading waterfalls under the aurora.",
  },
  {
    id: 6,
    name: "Level 6 – The Eternal Frost",
    shortName: "The Eternal Frost",
    difficulty: "Extreme",
    diffClass: "extreme",
    description: "Infiltrate the Frozen Castle and shatter the Eternal Frost Guardian.",
  },
];

export class LevelManager {
  constructor() {
    this.levels = new Map();
    this.save = this.loadSave();
  }

  registerLevel(id, levelData) {
    this.levels.set(id, levelData);
  }

  getLevel(id) {
    return this.levels.get(id) || null;
  }

  isImplemented(id) {
    return this.levels.has(id);
  }

  getDefaultSave() {
    return {
      unlockedLevel: 1,
      completed: {},
      bestScores: {},
      bestTimes: {},
      bestCrystals: {},
      settings: {
        audio: true,
        volume: 65,
        particles: true,
        shake: true,
      },
    };
  }

  loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return this.getDefaultSave();
      const parsed = JSON.parse(raw);
      return {
        ...this.getDefaultSave(),
        ...parsed,
        settings: {
          ...this.getDefaultSave().settings,
          ...(parsed.settings || {}),
        },
      };
    } catch {
      return this.getDefaultSave();
    }
  }

  persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }

  resetProgress() {
    const keepSettings = { ...this.save.settings };
    this.save = this.getDefaultSave();
    this.save.settings = keepSettings;
    this.persist();
  }

  isUnlocked(id) {
    return id <= this.save.unlockedLevel && this.isImplemented(id);
  }

  isCompleted(id) {
    return Boolean(this.save.completed[id]);
  }

  recordCompletion(id, score, timeSec, collected = 0, total = 0) {
    this.save.completed[id] = true;
    const prevBest = this.save.bestScores[id] || 0;
    if (score > prevBest) {
      this.save.bestScores[id] = score;
    }
    const prevTime = this.save.bestTimes[id];
    if (prevTime == null || timeSec < prevTime) {
      this.save.bestTimes[id] = timeSec;
    }
    if (!this.save.bestCrystals) this.save.bestCrystals = {};
    const prevCrystals = this.save.bestCrystals[id]?.collected ?? 0;
    if (collected >= prevCrystals) {
      this.save.bestCrystals[id] = { collected, total };
    }
    if (id >= this.save.unlockedLevel && id < 6) {
      this.save.unlockedLevel = id + 1;
    }
    this.persist();
  }

  getTotalBestScore() {
    return Object.values(this.save.bestScores).reduce((sum, v) => sum + v, 0);
  }

  getCompletedCount() {
    return Object.values(this.save.completed).filter(Boolean).length;
  }

  updateSetting(key, value) {
    this.save.settings[key] = value;
    this.persist();
  }
}
