import { DAILY_REWARDS, STAGES, TOTAL_LEVELS } from './constants';
import type { CannonSkinId, GameSettings, SaveData, SpecialBubble, StageId } from './types';

const STORAGE_KEY = 'bubble_shooter_ultimate_save_v1';

export const DEFAULT_SAVE: SaveData = {
  unlockedLevel: 1,
  levelStars: {},
  levelBestScores: {},
  highScore: 0,
  coins: 180,
  boosters: {
    bomb: 2,
    rainbow: 2,
    fireball: 1,
  },
  dailyStreak: 0,
  lastClaimDate: null,
  unlockedSkins: ['classic'],
  activeSkin: 'classic',
  activeStage: 'twilight',
  settings: {
    soundEnabled: true,
    musicEnabled: true,
    aimAssist: true,
    colorblindIcons: true,
    hapticsEnabled: true,
  },
  totalPops: 0,
};

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function cloneDefaultSave(): SaveData {
  return {
    ...DEFAULT_SAVE,
    levelStars: {},
    levelBestScores: {},
    boosters: { ...DEFAULT_SAVE.boosters },
    unlockedSkins: [...DEFAULT_SAVE.unlockedSkins],
    settings: { ...DEFAULT_SAVE.settings },
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      unlockedLevel: Math.min(
        TOTAL_LEVELS,
        Math.max(1, Number(parsed.unlockedLevel) || 1)
      ),
      levelStars:
        parsed.levelStars && typeof parsed.levelStars === 'object'
          ? parsed.levelStars
          : {},
      levelBestScores:
        parsed.levelBestScores && typeof parsed.levelBestScores === 'object'
          ? parsed.levelBestScores
          : {},
      highScore: Math.max(0, Number(parsed.highScore) || 0),
      coins: Math.max(0, Number.isFinite(parsed.coins) ? Number(parsed.coins) : DEFAULT_SAVE.coins),
      boosters: {
        bomb: Math.max(0, Number(parsed.boosters?.bomb ?? DEFAULT_SAVE.boosters.bomb)),
        rainbow: Math.max(0, Number(parsed.boosters?.rainbow ?? DEFAULT_SAVE.boosters.rainbow)),
        fireball: Math.max(0, Number(parsed.boosters?.fireball ?? DEFAULT_SAVE.boosters.fireball)),
      },
      dailyStreak: Math.max(0, Number(parsed.dailyStreak) || 0),
      lastClaimDate: typeof parsed.lastClaimDate === 'string' ? parsed.lastClaimDate : null,
      unlockedSkins: Array.isArray(parsed.unlockedSkins)
        ? (Array.from(new Set(['classic', ...parsed.unlockedSkins])) as CannonSkinId[])
        : ['classic'],
      activeSkin: parsed.activeSkin || 'classic',
      activeStage: STAGES.some((s) => s.id === parsed.activeStage)
        ? (parsed.activeStage as StageId)
        : DEFAULT_SAVE.activeStage,
      settings: {
        soundEnabled: parsed.settings?.soundEnabled ?? true,
        musicEnabled: parsed.settings?.musicEnabled ?? true,
        aimAssist: parsed.settings?.aimAssist ?? true,
        colorblindIcons: parsed.settings?.colorblindIcons ?? true,
        hapticsEnabled: parsed.settings?.hapticsEnabled ?? true,
      },
      totalPops: Math.max(0, Number(parsed.totalPops) || 0),
    };
  } catch {
    return cloneDefaultSave();
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-browsing exceptions
  }
}

export function resetSaveData(): SaveData {
  const fresh = cloneDefaultSave();
  persistSaveData(fresh);
  return fresh;
}

export function canClaimDailyReward(save: SaveData): boolean {
  return save.lastClaimDate !== getTodayKey();
}

export function getNextDailyDay(save: SaveData): number {
  const today = getTodayKey();
  if (save.lastClaimDate === today) {
    return Math.max(1, ((save.dailyStreak - 1) % 7) + 1);
  }
  return (save.dailyStreak % 7) + 1;
}

export function claimDailyReward(save: SaveData): {
  updated: SaveData;
  claimedDay: number;
  coins: number;
  booster?: SpecialBubble;
  boosterCount?: number;
} | null {
  if (!canClaimDailyReward(save)) return null;
  const nextDay = (save.dailyStreak % 7) + 1;
  const reward = DAILY_REWARDS[nextDay - 1];
  const boosters = { ...save.boosters };
  if (reward.booster && reward.boosterCount) {
    boosters[reward.booster] += reward.boosterCount;
  }
  const updated: SaveData = {
    ...save,
    coins: save.coins + reward.coins,
    boosters,
    dailyStreak: nextDay,
    lastClaimDate: getTodayKey(),
  };
  persistSaveData(updated);
  return {
    updated,
    claimedDay: nextDay,
    coins: reward.coins,
    booster: reward.booster,
    boosterCount: reward.boosterCount,
  };
}

export function updateSettings(save: SaveData, patch: Partial<GameSettings>): SaveData {
  const updated: SaveData = {
    ...save,
    settings: { ...save.settings, ...patch },
  };
  persistSaveData(updated);
  return updated;
}

export function getTotalStars(save: SaveData): number {
  return Object.values(save.levelStars).reduce((sum, s) => sum + s, 0);
}
