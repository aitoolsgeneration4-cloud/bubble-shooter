export type BubbleColor = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange';

export type SpecialBubble = 'bomb' | 'rainbow' | 'fireball';

export type BubbleKind = BubbleColor | SpecialBubble;

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type CannonSkinId = 'classic' | 'royal' | 'galaxy' | 'solar';

export type StageId =
  | 'ocean'
  | 'twilight'
  | 'emerald'
  | 'sunset'
  | 'crystal'
  | 'galaxy';

export interface StageTheme {
  id: StageId;
  stageNumber: number;
  name: string;
  tagline: string;
  levelRange: [number, number];
  arenaTop: string;
  arenaMid: string;
  arenaLow: string;
  arenaFloor: string;
  rayColor: string;
  orbHues: string[];
  wallStroke: string;
  floorGlow: string;
  pageBg: string;
  accent: string;
  chipColor: string;
}

export type ScreenName = 'home' | 'levels' | 'game';

export type GameStatus = 'playing' | 'paused' | 'won' | 'lost' | 'clearing';

export type ModalName = 'none' | 'settings' | 'shop' | 'daily' | 'pause';

export interface GridBubble {
  row: number;
  col: number;
  kind: BubbleKind;
  wobble: number;
  wobbleAngle: number;
  wobblePhase: number;
  spawnScale: number;
  pulsePhase: number;
}

export interface FlyingBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: BubbleKind;
  trail: Array<{ x: number; y: number; alpha: number }>;
  hitSet: Set<string>;
}

export interface FallingBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  vRot: number;
  kind: BubbleKind;
  alpha: number;
  bounced: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  shape: 'circle' | 'star' | 'ring' | 'spark';
  rotation: number;
  vRot: number;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  lineWidth: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  shape: 'rect' | 'circle';
}

export interface LevelCell {
  row: number;
  col: number;
  kind: BubbleKind;
}

export interface LevelConfig {
  id: number;
  name: string;
  difficulty: Difficulty;
  colors: BubbleColor[];
  maxShots: number;
  targetScore: number;
  starThresholds: [number, number, number];
  coinReward: number;
  patternName: string;
  cells: LevelCell[];
}

export interface BoosterInventory {
  bomb: number;
  rainbow: number;
  fireball: number;
}

export interface GameSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  aimAssist: boolean;
  colorblindIcons: boolean;
  hapticsEnabled: boolean;
}

export interface SaveData {
  unlockedLevel: number;
  levelStars: Record<number, number>;
  levelBestScores: Record<number, number>;
  highScore: number;
  coins: number;
  boosters: BoosterInventory;
  dailyStreak: number;
  lastClaimDate: string | null;
  unlockedSkins: CannonSkinId[];
  activeSkin: CannonSkinId;
  activeStage: StageId;
  settings: GameSettings;
  totalPops: number;
}

export interface GameHudSnapshot {
  level: number;
  difficulty: Difficulty;
  patternName: string;
  score: number;
  targetScore: number;
  starThresholds: [number, number, number];
  shotsLeft: number;
  maxShots: number;
  bubblesLeft: number;
  currentBubble: BubbleKind;
  nextBubble: BubbleKind;
  armedBooster: SpecialBubble | null;
  status: GameStatus;
  combo: number;
  earnedStars: number;
  coinsEarned: number;
  bonusScore: number;
  isNewHighScore: boolean;
  loseReason: 'shots' | 'danger' | null;
  dangerRatio: number;
}

export interface CannonSkin {
  id: CannonSkinId;
  name: string;
  cost: number;
  description: string;
  baseColor: string;
  barrelTop: string;
  barrelMid: string;
  barrelDark: string;
  accent: string;
  glow: string;
}

export interface DailyRewardDay {
  day: number;
  coins: number;
  booster?: SpecialBubble;
  boosterCount?: number;
  label: string;
}
