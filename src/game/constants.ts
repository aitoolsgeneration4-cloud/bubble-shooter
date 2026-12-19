import type { BubbleColor, CannonSkin, DailyRewardDay, StageId, StageTheme } from './types';

// Logical coordinate space for consistent physics across all screen sizes
export const LOGICAL_WIDTH = 440;
export const LOGICAL_HEIGHT = 760;

export const ARENA_LEFT = 14;
export const ARENA_RIGHT = LOGICAL_WIDTH - 14;
export const ARENA_WIDTH = ARENA_RIGHT - ARENA_LEFT;
export const ARENA_TOP = 14;

export const GRID_COLS_EVEN = 11;
export const GRID_COLS_ODD = 10;

// 11 bubbles across ARENA_WIDTH (412px) => diameter = 37.45 => radius ~ 18.72
export const BUBBLE_RADIUS = ARENA_WIDTH / (GRID_COLS_EVEN * 2);
export const BUBBLE_DIAMETER = BUBBLE_RADIUS * 2;
export const ROW_HEIGHT = BUBBLE_RADIUS * Math.sqrt(3);

export const MAX_GRID_ROWS = 15;
export const DANGER_ROW = 12;
export const DANGER_Y = ARENA_TOP + BUBBLE_RADIUS + DANGER_ROW * ROW_HEIGHT;

export const SHOOTER_X = LOGICAL_WIDTH / 2;
export const SHOOTER_Y = LOGICAL_HEIGHT - 84;
export const SHOOT_SPEED = 980; // px/sec in logical coordinates
export const MIN_AIM_ANGLE = -Math.PI + 0.22; // ~167 deg
export const MAX_AIM_ANGLE = -0.22; // ~13 deg

export const TOTAL_LEVELS = 120;

export const ALL_COLORS: BubbleColor[] = [
  'red',
  'blue',
  'green',
  'yellow',
  'purple',
  'orange',
];

export interface BubblePalette {
  highlight: string;
  mid: string;
  deep: string;
  rim: string;
  particle: string;
  glow: string;
  label: string;
}

export const BUBBLE_PALETTES: Record<BubbleColor, BubblePalette> = {
  red: {
    highlight: '#ffb0c8',
    mid: '#ff3468',
    deep: '#9e0b38',
    rim: '#ff8fb3',
    particle: '#ff4f7d',
    glow: 'rgba(255, 52, 104, 0.55)',
    label: 'Ruby',
  },
  blue: {
    highlight: '#a6e5ff',
    mid: '#239aff',
    deep: '#0743ad',
    rim: '#82d2ff',
    particle: '#47b2ff',
    glow: 'rgba(35, 154, 255, 0.55)',
    label: 'Sapphire',
  },
  green: {
    highlight: '#b8ffdc',
    mid: '#19d678',
    deep: '#066f3d',
    rim: '#7ef5bc',
    particle: '#34e88e',
    glow: 'rgba(25, 214, 120, 0.5)',
    label: 'Emerald',
  },
  yellow: {
    highlight: '#fff5b5',
    mid: '#ffc619',
    deep: '#b86300',
    rim: '#ffe475',
    particle: '#ffd242',
    glow: 'rgba(255, 198, 25, 0.55)',
    label: 'Amber',
  },
  purple: {
    highlight: '#f2c2ff',
    mid: '#b147ff',
    deep: '#4e0f96',
    rim: '#d991ff',
    particle: '#c66bff',
    glow: 'rgba(177, 71, 255, 0.55)',
    label: 'Amethyst',
  },
  orange: {
    highlight: '#ffd4ab',
    mid: '#ff7426',
    deep: '#a63400',
    rim: '#ffaa6e',
    particle: '#ff8e47',
    glow: 'rgba(255, 116, 38, 0.55)',
    label: 'Coral',
  },
};

export const BOOSTER_COSTS = {
  bomb: 90,
  rainbow: 110,
  fireball: 140,
  continueShots: 120,
  starterPack: 270,
} as const;

export const CANNON_SKINS: CannonSkin[] = [
  {
    id: 'classic',
    name: 'Classic Brass',
    cost: 0,
    description: 'Polished brass barrel with sapphire core.',
    baseColor: '#1e3268',
    barrelTop: '#ffe399',
    barrelMid: '#d99b26',
    barrelDark: '#7a4f0a',
    accent: '#4cc3ff',
    glow: 'rgba(76, 195, 255, 0.5)',
  },
  {
    id: 'royal',
    name: 'Royal Amethyst',
    cost: 280,
    description: 'Regal violet plating with silver trim.',
    baseColor: '#2c1759',
    barrelTop: '#f3d1ff',
    barrelMid: '#a955f7',
    barrelDark: '#47157a',
    accent: '#f472b6',
    glow: 'rgba(192, 132, 252, 0.55)',
  },
  {
    id: 'galaxy',
    name: 'Galaxy Pulse',
    cost: 460,
    description: 'Deep cobalt alloy lit by cyan nebula rings.',
    baseColor: '#0e2447',
    barrelTop: '#aef7ff',
    barrelMid: '#1ca4db',
    barrelDark: '#063d66',
    accent: '#34d399',
    glow: 'rgba(56, 224, 255, 0.58)',
  },
  {
    id: 'solar',
    name: 'Solar Crown',
    cost: 680,
    description: 'Radiant rose-gold cannon forged for champions.',
    baseColor: '#451833',
    barrelTop: '#fff3ba',
    barrelMid: '#ff8a3d',
    barrelDark: '#8c2810',
    accent: '#fde047',
    glow: 'rgba(255, 196, 61, 0.62)',
  },
];

export const DAILY_REWARDS: DailyRewardDay[] = [
  { day: 1, coins: 60, label: '60 Coins' },
  { day: 2, coins: 90, label: '90 Coins' },
  { day: 3, coins: 100, booster: 'bomb', boosterCount: 1, label: '100 Coins + 1 Bomb' },
  { day: 4, coins: 140, label: '140 Coins' },
  { day: 5, coins: 160, booster: 'rainbow', boosterCount: 1, label: '160 Coins + 1 Rainbow' },
  { day: 6, coins: 220, label: '220 Coins' },
  { day: 7, coins: 350, booster: 'fireball', boosterCount: 2, label: '350 Coins + 2 Fireballs' },
];

export const STAGES: StageTheme[] = [
  {
    id: 'ocean',
    stageNumber: 1,
    name: 'Ocean Lagoon',
    tagline: 'Sunlit azure waters & sea caustics',
    levelRange: [1, 20],
    arenaTop: '#0d296b',
    arenaMid: '#123e7a',
    arenaLow: '#0e285c',
    arenaFloor: '#071636',
    rayColor: '125, 211, 252',
    orbHues: [
      'rgba(56, 189, 248, 0.36)',
      'rgba(45, 212, 191, 0.32)',
      'rgba(147, 197, 253, 0.28)',
      'rgba(103, 232, 249, 0.24)',
    ],
    wallStroke: 'rgba(125, 211, 252, 0.34)',
    floorGlow: 'rgba(14, 165, 233, 0.38)',
    pageBg:
      'radial-gradient(ellipse 80% 55% at 50% 0%, rgba(14, 165, 233, 0.34) 0%, transparent 65%), radial-gradient(ellipse 65% 50% at 85% 32%, rgba(45, 212, 191, 0.22) 0%, transparent 60%), linear-gradient(180deg, #071e4f 0%, #0e3268 52%, #071433 100%)',
    accent: '#38bdf8',
    chipColor: 'from-sky-400 to-cyan-600',
  },
  {
    id: 'twilight',
    stageNumber: 2,
    name: 'Twilight Kingdom',
    tagline: 'Royal cobalt skies & violet aurora',
    levelRange: [21, 40],
    arenaTop: '#0f205c',
    arenaMid: '#241e6b',
    arenaLow: '#231454',
    arenaFloor: '#120b33',
    rayColor: '196, 181, 253',
    orbHues: [
      'rgba(96, 165, 250, 0.34)',
      'rgba(167, 139, 250, 0.36)',
      'rgba(244, 114, 182, 0.25)',
      'rgba(129, 140, 248, 0.28)',
    ],
    wallStroke: 'rgba(167, 139, 250, 0.32)',
    floorGlow: 'rgba(139, 92, 246, 0.38)',
    pageBg:
      'radial-gradient(ellipse 80% 55% at 50% 0%, rgba(99, 102, 241, 0.32) 0%, transparent 65%), radial-gradient(ellipse 65% 50% at 85% 30%, rgba(168, 85, 247, 0.28) 0%, transparent 60%), linear-gradient(180deg, #0b1644 0%, #1d1c62 50%, #1b1147 100%)',
    accent: '#a78bfa',
    chipColor: 'from-indigo-400 to-purple-600',
  },
  {
    id: 'emerald',
    stageNumber: 3,
    name: 'Emerald Garden',
    tagline: 'Enchanted forest glow & golden fireflies',
    levelRange: [41, 60],
    arenaTop: '#0b3838',
    arenaMid: '#0f4c46',
    arenaLow: '#0b3536',
    arenaFloor: '#061c21',
    rayColor: '110, 231, 183',
    orbHues: [
      'rgba(52, 211, 153, 0.35)',
      'rgba(163, 230, 53, 0.26)',
      'rgba(45, 212, 191, 0.3)',
      'rgba(253, 224, 71, 0.24)',
    ],
    wallStroke: 'rgba(110, 231, 183, 0.34)',
    floorGlow: 'rgba(16, 185, 129, 0.36)',
    pageBg:
      'radial-gradient(ellipse 80% 55% at 50% 0%, rgba(16, 185, 129, 0.30) 0%, transparent 65%), radial-gradient(ellipse 65% 50% at 80% 35%, rgba(20, 184, 166, 0.24) 0%, transparent 60%), linear-gradient(180deg, #06282a 0%, #0d403d 50%, #051c20 100%)',
    accent: '#34d399',
    chipColor: 'from-emerald-400 to-teal-600',
  },
  {
    id: 'sunset',
    stageNumber: 4,
    name: 'Sunset Reef',
    tagline: 'Warm coral horizon & plum twilight',
    levelRange: [61, 80],
    arenaTop: '#3c194f',
    arenaMid: '#5b224f',
    arenaLow: '#361540',
    arenaFloor: '#1b0b26',
    rayColor: '253, 186, 116',
    orbHues: [
      'rgba(251, 146, 60, 0.35)',
      'rgba(244, 114, 182, 0.32)',
      'rgba(251, 191, 36, 0.28)',
      'rgba(232, 121, 249, 0.25)',
    ],
    wallStroke: 'rgba(253, 186, 116, 0.34)',
    floorGlow: 'rgba(249, 115, 22, 0.35)',
    pageBg:
      'radial-gradient(ellipse 80% 55% at 50% 0%, rgba(249, 115, 22, 0.30) 0%, transparent 65%), radial-gradient(ellipse 65% 50% at 82% 28%, rgba(236, 72, 153, 0.28) 0%, transparent 60%), linear-gradient(180deg, #2d1140 0%, #4b1d47 52%, #1d0c28 100%)',
    accent: '#fb923c',
    chipColor: 'from-orange-400 to-rose-600',
  },
  {
    id: 'crystal',
    stageNumber: 5,
    name: 'Crystal Cavern',
    tagline: 'Glacial prism light & sapphire quartz',
    levelRange: [81, 100],
    arenaTop: '#0e2545',
    arenaMid: '#15395e',
    arenaLow: '#11254a',
    arenaFloor: '#081229',
    rayColor: '186, 230, 253',
    orbHues: [
      'rgba(103, 232, 249, 0.36)',
      'rgba(196, 181, 253, 0.3)',
      'rgba(186, 230, 253, 0.32)',
      'rgba(96, 165, 250, 0.28)',
    ],
    wallStroke: 'rgba(186, 230, 253, 0.38)',
    floorGlow: 'rgba(34, 211, 238, 0.34)',
    pageBg:
      'radial-gradient(ellipse 80% 55% at 50% 0%, rgba(34, 211, 238, 0.28) 0%, transparent 65%), radial-gradient(ellipse 65% 50% at 80% 30%, rgba(129, 140, 248, 0.28) 0%, transparent 60%), linear-gradient(180deg, #091b38 0%, #113054 50%, #071226 100%)',
    accent: '#67e8f9',
    chipColor: 'from-cyan-300 to-blue-600',
  },
  {
    id: 'galaxy',
    stageNumber: 6,
    name: 'Solar Galaxy',
    tagline: 'Starlight nebula & golden cosmic rays',
    levelRange: [101, 120],
    arenaTop: '#160d3d',
    arenaMid: '#2d1259',
    arenaLow: '#1b0f42',
    arenaFloor: '#09051c',
    rayColor: '253, 224, 71',
    orbHues: [
      'rgba(253, 224, 71, 0.32)',
      'rgba(232, 121, 249, 0.34)',
      'rgba(56, 189, 248, 0.3)',
      'rgba(251, 146, 60, 0.26)',
    ],
    wallStroke: 'rgba(253, 224, 71, 0.32)',
    floorGlow: 'rgba(217, 70, 239, 0.38)',
    pageBg:
      'radial-gradient(ellipse 80% 55% at 50% 0%, rgba(250, 204, 21, 0.24) 0%, transparent 62%), radial-gradient(ellipse 65% 50% at 84% 30%, rgba(217, 70, 239, 0.3) 0%, transparent 60%), linear-gradient(180deg, #10082f 0%, #240f4a 52%, #0b0520 100%)',
    accent: '#fde047',
    chipColor: 'from-amber-300 to-fuchsia-600',
  },
];

export function getStageById(id: StageId): StageTheme {
  return STAGES.find((s) => s.id === id) || STAGES[1];
}

export function getStageForLevel(levelId: number): StageTheme {
  return (
    STAGES.find((s) => levelId >= s.levelRange[0] && levelId <= s.levelRange[1]) ||
    STAGES[0]
  );
}

export function isSpecial(kind: string): kind is 'bomb' | 'rainbow' | 'fireball' {
  return kind === 'bomb' || kind === 'rainbow' || kind === 'fireball';
}

export function getColsForRow(row: number): number {
  return row % 2 === 0 ? GRID_COLS_EVEN : GRID_COLS_ODD;
}

export function gridToPixel(row: number, col: number): { x: number; y: number } {
  const offsetX = row % 2 === 1 ? BUBBLE_RADIUS : 0;
  return {
    x: ARENA_LEFT + BUBBLE_RADIUS + offsetX + col * BUBBLE_DIAMETER,
    y: ARENA_TOP + BUBBLE_RADIUS + row * ROW_HEIGHT,
  };
}

export function getNeighbors(row: number, col: number): Array<{ row: number; col: number }> {
  const odd = row % 2 === 1;
  const deltas = odd
    ? [
        [0, -1],
        [0, 1],
        [-1, 0],
        [-1, 1],
        [1, 0],
        [1, 1],
      ]
    : [
        [0, -1],
        [0, 1],
        [-1, -1],
        [-1, 0],
        [1, -1],
        [1, 0],
      ];

  const result: Array<{ row: number; col: number }> = [];
  for (const [dr, dc] of deltas) {
    const nr = row + dr;
    const nc = col + dc;
    if (nr >= 0 && nr < MAX_GRID_ROWS && nc >= 0 && nc < getColsForRow(nr)) {
      result.push({ row: nr, col: nc });
    }
  }
  return result;
}
