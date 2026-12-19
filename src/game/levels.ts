import { ALL_COLORS, getColsForRow, getNeighbors, TOTAL_LEVELS } from './constants';
import type { BubbleColor, BubbleKind, Difficulty, LevelCell, LevelConfig } from './types';

// Deterministic PRNG so every level is identical across reloads & offline
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PATTERN_NAMES = [
  'Horizon Arch',
  'Twin Diamonds',
  'Cascade Stripes',
  'Emerald Crown',
  'Crystal Pyramid',
  'Starlight Wave',
  'Harbor Pillars',
  'Prism Checker',
  'Royal Fortress',
  'Skyline Steps',
  'Lagoon Heart',
  'Nebula Ring',
] as const;

function pickPalette(level: number, rng: () => number): {
  colors: BubbleColor[];
  difficulty: Difficulty;
} {
  let difficulty: Difficulty = 'Easy';
  let count = 4;
  if (level <= 30) {
    difficulty = 'Easy';
    count = level <= 10 ? 3 : 4;
  } else if (level <= 75) {
    difficulty = 'Medium';
    count = level <= 50 ? 4 : 5;
  } else {
    difficulty = 'Hard';
    count = level <= 95 ? 5 : 6;
  }

  // Rotate starting colors across levels for fresh visual variety
  const shuffled = [...ALL_COLORS];
  const offset = (level - 1) % ALL_COLORS.length;
  const rotated = [...shuffled.slice(offset), ...shuffled.slice(0, offset)];
  if (level > 6) {
    for (let i = rotated.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [rotated[i], rotated[j]] = [rotated[j], rotated[i]];
    }
  }
  return { colors: rotated.slice(0, count), difficulty };
}

function generatePatternCells(
  level: number,
  colors: BubbleColor[],
  patternIdx: number,
  rng: () => number
): LevelCell[] {
  const cells: LevelCell[] = [];
  const rows = Math.min(9, 4 + Math.floor((level - 1) / 14));
  const cCount = colors.length;

  const push = (row: number, col: number, kind: BubbleKind) => {
    const maxCols = getColsForRow(row);
    if (col < 0 || col >= maxCols) return;
    cells.push({ row, col, kind });
  };

  for (let r = 0; r < rows; r++) {
    const cols = getColsForRow(r);
    const center = (cols - 1) / 2;

    for (let c = 0; c < cols; c++) {
      const dist = Math.abs(c - center);
      let keep = true;
      let colorIdx = (r + c) % cCount;

      switch (patternIdx) {
        case 0: // Horizon Arch
          keep = !(r >= rows - 2 && dist < 1.8) && !(r === rows - 1 && dist < 2.9);
          colorIdx = Math.floor((r + Math.abs(c - center)) % cCount);
          break;
        case 1: // Twin Diamonds
          if (r === 0) keep = true;
          else keep = Math.abs(c - 2.2) <= Math.max(1.2, 3 - r * 0.45) || Math.abs(c - (cols - 3.2)) <= Math.max(1.2, 3 - r * 0.45);
          colorIdx = (Math.floor(dist) + r) % cCount;
          break;
        case 2: // Cascade Stripes
          keep = r < 2 || (c + r) % 4 !== 0 || level > 45;
          colorIdx = Math.floor((c + r * 0.5) % cCount);
          break;
        case 3: // Emerald Crown
          keep = r <= 1 || c === 0 || c === cols - 1 || Math.abs(c - center) <= 1.2 || (r % 2 === 0 && c % 2 === 0);
          colorIdx = r % cCount;
          break;
        case 4: // Crystal Pyramid
          keep = dist <= Math.max(1.5, cols / 2 - r * 0.52);
          colorIdx = (Math.floor(dist * 1.4) + r) % cCount;
          break;
        case 5: { // Starlight Wave
          const wave = Math.sin((c / Math.max(1, cols - 1)) * Math.PI * 2 + level * 0.4);
          keep = r < Math.round(rows - 1.5 + wave * 1.3);
          colorIdx = (r + Math.floor(c / 2)) % cCount;
          break;
        }
        case 6: // Harbor Pillars
          keep = r <= 1 || c % 3 !== 1 || r === rows - 1;
          colorIdx = Math.floor(c / 2 + r) % cCount;
          break;
        case 7: // Prism Checker
          keep = r <= 1 || (r + c) % 2 === 0 || r === 2;
          colorIdx = (r * 2 + c) % cCount;
          break;
        case 8: // Royal Fortress
          keep = r <= 1 || (r < rows - 1 ? c !== 2 && c !== cols - 3 : dist <= 2.4);
          colorIdx = (Math.floor(Math.abs(c - center)) + (r % 2)) % cCount;
          break;
        case 9: // Skyline Steps
          keep = r < rows - Math.floor(Math.abs(c - center) * 0.72);
          colorIdx = (Math.floor(c / 2) + (r % cCount)) % cCount;
          break;
        case 10: { // Lagoon Heart
          const nx = (c - center) / 4.2;
          const ny = (r - (rows - 1) * 0.42) / 3.4;
          keep = r === 0 || nx * nx + ny * ny <= 1.25;
          colorIdx = Math.floor(Math.hypot(nx, ny) * 2.6 + level) % cCount;
          break;
        }
        default: { // Nebula Ring
          const d = Math.hypot((c - center) * 0.85, r - (rows - 1) * 0.48);
          keep = r === 0 || d <= 3.6;
          if (r >= 2 && r <= rows - 2 && d < 1.15 && level > 20) keep = false;
          colorIdx = (Math.floor(d) + r) % cCount;
          break;
        }
      }

      if (!keep) continue;

      // Occasional color cluster cohesion so match-3 pops feel super rewarding
      let finalColor = colors[colorIdx % cCount];
      if (cells.length > 0 && rng() < 0.28) {
        const prev = cells[cells.length - 1];
        if (prev.row === r && prev.kind !== 'bomb' && prev.kind !== 'rainbow' && prev.kind !== 'fireball') {
          finalColor = prev.kind as BubbleColor;
        }
      }
      push(r, c, finalColor);
    }
  }

  // Prune any cells not connected to the top row so no level starts with floating islands
  const cellMap = new Map<string, LevelCell>();
  for (const cell of cells) {
    cellMap.set(`${cell.row},${cell.col}`, cell);
  }
  const connected = new Set<string>();
  const queue: LevelCell[] = [];
  for (const cell of cells) {
    if (cell.row === 0) {
      const k = `${cell.row},${cell.col}`;
      connected.add(k);
      queue.push(cell);
    }
  }
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const n of getNeighbors(cur.row, cur.col)) {
      const nk = `${n.row},${n.col}`;
      if (!connected.has(nk) && cellMap.has(nk)) {
        connected.add(nk);
        queue.push(cellMap.get(nk)!);
      }
    }
  }
  const pruned = cells.filter((c) => connected.has(`${c.row},${c.col}`));

  // Ensure strategic specials are placed cleanly inside connected bubbles
  if (pruned.length > 18 && level >= 4) {
    const placeSpecial = (kind: BubbleKind, seedIdx: number) => {
      const idx = Math.floor(seedIdx) % pruned.length;
      if (pruned[idx].row >= 1) {
        pruned[idx].kind = kind;
      }
    };
    if (level % 5 === 0 || (level >= 12 && rng() < 0.55)) {
      placeSpecial('bomb', pruned.length * (0.45 + rng() * 0.25));
    }
    if (level >= 8 && (level % 7 === 0 || (level >= 35 && rng() < 0.4))) {
      placeSpecial('rainbow', pruned.length * (0.28 + rng() * 0.25));
    }
    if (level >= 55 && level % 9 === 0) {
      placeSpecial('bomb', pruned.length * 0.72);
    }
  }

  return pruned;
}

const levelCache = new Map<number, LevelConfig>();

export function getLevelConfig(levelId: number): LevelConfig {
  const safeId = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(levelId)));
  const cached = levelCache.get(safeId);
  if (cached) return cached;

  const rng = mulberry32(safeId * 7919 + 104729);
  const { colors, difficulty } = pickPalette(safeId, rng);
  const patternIdx = (safeId - 1) % PATTERN_NAMES.length;
  const cells = generatePatternCells(safeId, colors, patternIdx, rng);

  // Calibrate shots generously early on, tighter as difficulty scales
  const baseShotRatio =
    difficulty === 'Easy' ? 0.68 : difficulty === 'Medium' ? 0.56 : 0.48;
  const maxShots = Math.max(
    18,
    Math.min(48, Math.round(cells.length * baseShotRatio + (difficulty === 'Easy' ? 8 : 5)))
  );

  // Score calculation aligned with 100 pts/pop + bonuses
  const expectedClearScore = cells.length * 100;
  const targetScore = Math.round((expectedClearScore * (difficulty === 'Easy' ? 0.85 : 0.95)) / 50) * 50;
  const star1 = targetScore;
  const star2 = Math.round((expectedClearScore * 1.32) / 50) * 50;
  const star3 = Math.round((expectedClearScore * 1.75) / 50) * 50;

  const coinReward =
    difficulty === 'Easy'
      ? 25 + Math.floor(safeId * 0.6)
      : difficulty === 'Medium'
        ? 42 + Math.floor((safeId - 30) * 0.6)
        : 65 + Math.floor((safeId - 75) * 0.8);

  const config: LevelConfig = {
    id: safeId,
    name: `Level ${safeId}`,
    difficulty,
    colors,
    maxShots,
    targetScore,
    starThresholds: [star1, star2, star3],
    coinReward,
    patternName: PATTERN_NAMES[patternIdx],
    cells,
  };

  levelCache.set(safeId, config);
  return config;
}

export function getAllLevelsMeta(): Array<{
  id: number;
  difficulty: Difficulty;
  patternName: string;
  bubbleCount: number;
  maxShots: number;
}> {
  const list = [];
  for (let i = 1; i <= TOTAL_LEVELS; i++) {
    const cfg = getLevelConfig(i);
    list.push({
      id: cfg.id,
      difficulty: cfg.difficulty,
      patternName: cfg.patternName,
      bubbleCount: cfg.cells.length,
      maxShots: cfg.maxShots,
    });
  }
  return list;
}
