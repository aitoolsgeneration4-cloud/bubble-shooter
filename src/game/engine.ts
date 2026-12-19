import { soundManager } from './audio';
import {
  ARENA_LEFT,
  ARENA_RIGHT,
  ARENA_TOP,
  BUBBLE_DIAMETER,
  BUBBLE_RADIUS,
  DANGER_Y,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  MAX_AIM_ANGLE,
  MAX_GRID_ROWS,
  MIN_AIM_ANGLE,
  SHOOTER_X,
  SHOOTER_Y,
  SHOOT_SPEED,
  getColsForRow,
  getNeighbors,
  gridToPixel,
  isSpecial,
} from './constants';
import { getLevelConfig } from './levels';
import { BubbleRenderer, type AimPoint, type AmbientOrb } from './renderer';
import type {
  BubbleColor,
  BubbleKind,
  CannonSkinId,
  ConfettiPiece,
  FallingBubble,
  FloatingText,
  FlyingBubble,
  GameHudSnapshot,
  GameStatus,
  GridBubble,
  LevelConfig,
  Particle,
  Shockwave,
  SpecialBubble,
  StageId,
} from './types';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: GameHudSnapshot) => void;
  onLevelComplete: (payload: {
    level: number;
    score: number;
    stars: number;
    coinsEarned: number;
    bonusScore: number;
    pops: number;
  }) => void;
  onGameOver: (payload: {
    level: number;
    score: number;
    reason: 'shots' | 'danger';
  }) => void;
  onConsumeBooster: (booster: SpecialBubble) => void;
}

const CONFETTI_COLORS = ['#ff3468', '#239aff', '#19d678', '#ffc619', '#b147ff', '#ffffff', '#ff7426'];

export class BubbleGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer = new BubbleRenderer();
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTs = 0;
  private time = 0;
  private destroyed = false;

  private levelConfig: LevelConfig;
  private gridMap = new Map<string, GridBubble>();
  private flying: FlyingBubble | null = null;
  private falling: FallingBubble[] = [];
  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];
  private texts: FloatingText[] = [];
  private confetti: ConfettiPiece[] = [];
  private ambientOrbs: AmbientOrb[] = [];

  private score = 0;
  private bonusScore = 0;
  private coinsEarned = 0;
  private shotsLeft = 30;
  private combo = 0;
  private popsThisLevel = 0;
  private status: GameStatus = 'playing';
  private loseReason: 'shots' | 'danger' | null = null;
  private isNewHighScore = false;
  private highScoreRef = 0;

  private currentBubble: BubbleKind = 'blue';
  private nextBubble: BubbleKind = 'red';
  private baseCurrentBubble: BubbleKind = 'blue';
  private armedBooster: SpecialBubble | null = null;

  private aimAngle = -Math.PI / 2;
  private isPointerDown = false;
  private isAimingActive = false;
  private pointerId: number | null = null;
  private pointerCancelled = false;

  private recoil = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private wallFlashLeft = 0;
  private wallFlashRight = 0;
  private swapAnim = 0;
  private clearBonusTimer = 0;
  private clearSettleTimer = 0;

  private skinId: CannonSkinId = 'classic';
  private stageId: StageId = 'twilight';
  private aimAssist = true;
  private colorblindIcons = true;
  private hapticsEnabled = true;

  private cachedAimPoints: AimPoint[] = [];
  private cachedSnapPos: { x: number; y: number } | null = null;
  private aimDirty = true;

  private dpr = 1;
  private scale = 1;
  private offsetX = 0;
  private offsetY = 0;

  private hudEmitPending = false;
  private keysHeld = new Set<string>();

  constructor(
    canvas: HTMLCanvasElement,
    levelId: number,
    highScore: number,
    callbacks: EngineCallbacks
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.callbacks = callbacks;
    this.highScoreRef = highScore;
    this.levelConfig = getLevelConfig(levelId);

    this.initAmbientOrbs();
    this.loadLevel(levelId, highScore);
    this.handleResize();
    this.bindEvents();
    this.startLoop();
  }

  private initAmbientOrbs(): void {
    const hues = [
      'rgba(56, 189, 248, 0.35)',
      'rgba(167, 139, 250, 0.35)',
      'rgba(244, 114, 182, 0.25)',
      'rgba(52, 211, 153, 0.24)',
    ];
    this.ambientOrbs = Array.from({ length: 18 }, (_, i) => ({
      x: ARENA_LEFT + Math.random() * (ARENA_RIGHT - ARENA_LEFT),
      y: ARENA_TOP + Math.random() * (LOGICAL_HEIGHT - ARENA_TOP),
      r: 8 + Math.random() * 20,
      vy: -(10 + Math.random() * 18),
      vx: (Math.random() - 0.5) * 10,
      alpha: 0.14 + Math.random() * 0.2,
      hue: hues[i % hues.length],
      phase: Math.random() * Math.PI * 2,
    }));
  }

  private key(row: number, col: number): string {
    return `${row},${col}`;
  }

  public configure(opts: {
    skinId: CannonSkinId;
    stageId: StageId;
    aimAssist: boolean;
    colorblindIcons: boolean;
    hapticsEnabled: boolean;
    highScore: number;
  }): void {
    this.skinId = opts.skinId;
    this.stageId = opts.stageId;
    this.aimAssist = opts.aimAssist;
    this.colorblindIcons = opts.colorblindIcons;
    this.hapticsEnabled = opts.hapticsEnabled;
    this.highScoreRef = opts.highScore;
    this.aimDirty = true;
  }

  public loadLevel(levelId: number, highScore?: number): void {
    if (typeof highScore === 'number') this.highScoreRef = highScore;
    this.levelConfig = getLevelConfig(levelId);
    this.gridMap.clear();
    this.flying = null;
    this.falling = [];
    this.particles = [];
    this.shockwaves = [];
    this.texts = [];
    this.confetti = [];

    this.score = 0;
    this.bonusScore = 0;
    this.coinsEarned = 0;
    this.combo = 0;
    this.popsThisLevel = 0;
    this.shotsLeft = this.levelConfig.maxShots;
    this.status = 'playing';
    this.loseReason = null;
    this.isNewHighScore = false;
    this.armedBooster = null;
    this.aimAngle = -Math.PI / 2;
    this.recoil = 0;
    this.shakeTimer = 0;
    this.clearBonusTimer = 0;
    this.clearSettleTimer = 0;

    for (const cell of this.levelConfig.cells) {
      this.gridMap.set(this.key(cell.row, cell.col), {
        row: cell.row,
        col: cell.col,
        kind: cell.kind,
        wobble: 0,
        wobbleAngle: 0,
        wobblePhase: Math.random() * Math.PI * 2,
        spawnScale: 0.2,
        pulsePhase: Math.random() * Math.PI * 2,
      });
    }

    this.currentBubble = this.pickSmartColor();
    this.baseCurrentBubble = this.currentBubble;
    this.nextBubble = this.pickSmartColor();
    this.aimDirty = true;
    this.emitHud();
  }

  public restartLevel(): void {
    soundManager.playClick();
    this.loadLevel(this.levelConfig.id, this.highScoreRef);
  }

  public setPaused(paused: boolean): void {
    if (paused && this.status === 'playing') {
      this.status = 'paused';
      this.emitHud();
    } else if (!paused && this.status === 'paused') {
      this.status = 'playing';
      this.lastTs = performance.now();
      this.emitHud();
    }
  }

  public continueWithExtraShots(count: number): void {
    if (this.status !== 'lost') return;
    this.shotsLeft += count;
    this.status = 'playing';
    this.loseReason = null;
    // If danger caused loss, clear bottom row to give player breathing room
    const lowest = this.getLowestBubbleY();
    if (lowest >= DANGER_Y) {
      const toClear: GridBubble[] = [];
      for (const b of this.gridMap.values()) {
        const p = gridToPixel(b.row, b.col);
        if (p.y >= DANGER_Y - BUBBLE_DIAMETER * 1.1) {
          toClear.push(b);
        }
      }
      for (const b of toClear) {
        this.gridMap.delete(this.key(b.row, b.col));
        const pos = gridToPixel(b.row, b.col);
        this.spawnPopBurst(pos.x, pos.y, b.kind, 10);
      }
      this.dropFloatingBubbles();
    }
    this.aimDirty = true;
    soundManager.playRainbow();
    this.emitHud();
  }

  public armBooster(booster: SpecialBubble): void {
    if (this.status !== 'playing' || this.flying) return;
    if (this.armedBooster === booster) {
      this.armedBooster = null;
      this.currentBubble = this.baseCurrentBubble;
      soundManager.playClick();
    } else {
      this.armedBooster = booster;
      this.currentBubble = booster;
      soundManager.playRainbow();
    }
    this.swapAnim = 1;
    this.aimDirty = true;
    this.emitHud();
  }

  public swapBubbles(): void {
    if (this.status !== 'playing' || this.flying) return;
    if (this.armedBooster) {
      // Disarm booster first before swapping regular bubbles
      this.armedBooster = null;
      this.currentBubble = this.baseCurrentBubble;
    }
    const tmp = this.currentBubble;
    this.currentBubble = this.nextBubble;
    this.baseCurrentBubble = this.currentBubble;
    this.nextBubble = tmp;
    this.swapAnim = 1;
    this.aimDirty = true;
    soundManager.playSwap();
    this.vibrate(12);
    this.emitHud();
  }

  private vibrate(ms: number): void {
    if (!this.hapticsEnabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
    try {
      navigator.vibrate(ms);
    } catch {
      // Ignore unsupported devices
    }
  }

  private getAvailableColors(): BubbleColor[] {
    const set = new Set<BubbleColor>();
    for (const b of this.gridMap.values()) {
      if (!isSpecial(b.kind)) set.add(b.kind);
    }
    return set.size > 0 ? Array.from(set) : this.levelConfig.colors;
  }

  private pickSmartColor(): BubbleKind {
    const avail = this.getAvailableColors();
    return avail[Math.floor(Math.random() * avail.length)];
  }

  private getDangerRatio(): number {
    const lowest = this.getLowestBubbleY();
    if (lowest <= ARENA_TOP) return 0;
    const startWarn = DANGER_Y - BUBBLE_DIAMETER * 3.5;
    return Math.max(0, Math.min(1, (lowest - startWarn) / (DANGER_Y - startWarn)));
  }

  private getLowestBubbleY(): number {
    let maxY = 0;
    for (const b of this.gridMap.values()) {
      const p = gridToPixel(b.row, b.col);
      if (p.y > maxY) maxY = p.y;
    }
    return maxY;
  }

  private computeStars(score: number): number {
    const [s1, s2, s3] = this.levelConfig.starThresholds;
    if (score >= s3) return 3;
    if (score >= s2) return 2;
    if (score >= s1) return 1;
    return 1; // Clearing the board always earns at least 1 star
  }

  private scheduleHud(): void {
    this.hudEmitPending = true;
  }

  private emitHud(): void {
    this.hudEmitPending = false;
    this.callbacks.onHudUpdate({
      level: this.levelConfig.id,
      difficulty: this.levelConfig.difficulty,
      patternName: this.levelConfig.patternName,
      score: this.score,
      targetScore: this.levelConfig.targetScore,
      starThresholds: this.levelConfig.starThresholds,
      shotsLeft: this.shotsLeft,
      maxShots: this.levelConfig.maxShots,
      bubblesLeft: this.gridMap.size,
      currentBubble: this.currentBubble,
      nextBubble: this.nextBubble,
      armedBooster: this.armedBooster,
      status: this.status,
      combo: this.combo,
      earnedStars: this.status === 'won' ? this.computeStars(this.score) : 0,
      coinsEarned: this.coinsEarned,
      bonusScore: this.bonusScore,
      isNewHighScore: this.isNewHighScore,
      loseReason: this.loseReason,
      dangerRatio: this.getDangerRatio(),
    });
  }

  // ===== Event Binding =====

  private clientToLogical(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const cssX = clientX - rect.left;
    const cssY = clientY - rect.top;
    return {
      x: (cssX - this.offsetX) / this.scale,
      y: (cssY - this.offsetY) / this.scale,
    };
  }

  private updateAimFromPoint(lx: number, ly: number): boolean {
    const dx = lx - SHOOTER_X;
    const dy = ly - SHOOTER_Y;
    if (dy > -12) return false;
    let angle = Math.atan2(dy, dx);
    angle = Math.max(MIN_AIM_ANGLE, Math.min(MAX_AIM_ANGLE, angle));
    if (Math.abs(angle - this.aimAngle) > 0.001) {
      this.aimAngle = angle;
      this.aimDirty = true;
    }
    return true;
  }

  private isOverNextBubble(lx: number, ly: number): boolean {
    return Math.hypot(lx - (SHOOTER_X - 84), ly - (SHOOTER_Y + 20)) <= 30;
  }

  private onPointerDown = (e: PointerEvent): void => {
    soundManager.unlock();
    if (this.status !== 'playing') return;
    if (e.button === 2) {
      e.preventDefault();
      this.swapBubbles();
      return;
    }
    const pt = this.clientToLogical(e.clientX, e.clientY);
    if (this.isOverNextBubble(pt.x, pt.y)) {
      this.swapBubbles();
      return;
    }
    this.isPointerDown = true;
    this.pointerId = e.pointerId;
    this.pointerCancelled = false;
    this.isAimingActive = true;
    this.canvas.setPointerCapture?.(e.pointerId);
    const valid = this.updateAimFromPoint(pt.x, pt.y);
    if (!valid && pt.y > SHOOTER_Y + 12) {
      // Allow tapping directly on cannon center to swap
      if (Math.hypot(pt.x - SHOOTER_X, pt.y - SHOOTER_Y) <= 36) {
        this.swapBubbles();
        this.pointerCancelled = true;
      }
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.status !== 'playing') return;
    const pt = this.clientToLogical(e.clientX, e.clientY);
    if (this.isPointerDown && e.pointerId === this.pointerId) {
      const valid = this.updateAimFromPoint(pt.x, pt.y);
      this.pointerCancelled = !valid;
      this.isAimingActive = valid;
    } else if (e.pointerType === 'mouse') {
      const valid = this.updateAimFromPoint(pt.x, pt.y);
      this.isAimingActive = valid;
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.isPointerDown || e.pointerId !== this.pointerId) return;
    this.isPointerDown = false;
    this.pointerId = null;
    if (this.status !== 'playing') return;
    if (!this.pointerCancelled) {
      const pt = this.clientToLogical(e.clientX, e.clientY);
      if (this.updateAimFromPoint(pt.x, pt.y)) {
        this.shoot();
      }
    }
    this.pointerCancelled = false;
    if (e.pointerType !== 'mouse') {
      this.isAimingActive = false;
    }
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.status !== 'playing') return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      this.keysHeld.add('left');
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      this.keysHeld.add('right');
    } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'Enter') {
      e.preventDefault();
      soundManager.unlock();
      this.shoot();
    } else if (e.code === 'KeyS' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      e.preventDefault();
      this.swapBubbles();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keysHeld.delete('left');
    if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keysHeld.delete('right');
  };

  private handleResize = (): void => {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const width = Math.max(240, parent.clientWidth);
    const height = Math.max(320, parent.clientHeight);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);
    this.scale = Math.min(width / LOGICAL_WIDTH, height / LOGICAL_HEIGHT);
    this.offsetX = (width - LOGICAL_WIDTH * this.scale) / 2;
    this.offsetY = (height - LOGICAL_HEIGHT * this.scale) / 2;
  };

  private bindEvents(): void {
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.handleResize);
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.handleResize);
  }

  // ===== Gameplay Mechanics =====

  public shoot(): void {
    if (this.status !== 'playing' || this.flying || this.shotsLeft <= 0) return;

    const kind = this.currentBubble;
    const vx = Math.cos(this.aimAngle) * SHOOT_SPEED;
    const vy = Math.sin(this.aimAngle) * SHOOT_SPEED;

    this.flying = {
      x: SHOOTER_X + Math.cos(this.aimAngle) * 34,
      y: SHOOTER_Y + Math.sin(this.aimAngle) * 34,
      vx,
      vy,
      kind,
      trail: [],
      hitSet: new Set<string>(),
    };

    this.recoil = 1;
    this.shotsLeft = Math.max(0, this.shotsLeft - 1);

    if (this.armedBooster) {
      const used = this.armedBooster;
      this.armedBooster = null;
      this.callbacks.onConsumeBooster(used);
      // Restore regular queue bubble
      this.currentBubble = this.baseCurrentBubble;
    } else {
      this.currentBubble = this.nextBubble;
      this.baseCurrentBubble = this.currentBubble;
      this.nextBubble = this.pickSmartColor();
    }

    if (kind === 'fireball') {
      soundManager.playFireball();
    } else {
      soundManager.playShoot();
    }
    this.vibrate(14);
    this.aimDirty = true;
    this.scheduleHud();
  }

  private computeAimTrajectory(): void {
    this.aimDirty = false;
    this.cachedAimPoints = [];
    this.cachedSnapPos = null;

    if (!this.aimAssist || this.status !== 'playing' || this.flying) return;

    const pts: AimPoint[] = [];
    let x = SHOOTER_X;
    let y = SHOOTER_Y;
    let vx = Math.cos(this.aimAngle);
    let vy = Math.sin(this.aimAngle);
    const step = 6;
    let bounces = 0;
    const isFire = this.currentBubble === 'fireball';
    const maxLen = isFire ? 920 : 1280;

    pts.push({ x, y });

    for (let dist = 0; dist < maxLen; dist += step) {
      x += vx * step;
      y += vy * step;

      if (x - BUBBLE_RADIUS < ARENA_LEFT) {
        x = ARENA_LEFT + BUBBLE_RADIUS;
        vx = -vx;
        pts.push({ x, y });
        bounces++;
        if (bounces > 2) break;
      } else if (x + BUBBLE_RADIUS > ARENA_RIGHT) {
        x = ARENA_RIGHT - BUBBLE_RADIUS;
        vx = -vx;
        pts.push({ x, y });
        bounces++;
        if (bounces > 2) break;
      }

      if (y - BUBBLE_RADIUS <= ARENA_TOP) {
        y = ARENA_TOP + BUBBLE_RADIUS;
        pts.push({ x, y });
        if (!isFire) {
          const snap = this.findNearestOpenCell(x, y);
          if (snap) this.cachedSnapPos = gridToPixel(snap.row, snap.col);
        }
        break;
      }

      if (!isFire) {
        let hit = false;
        const collideDistSq = (BUBBLE_DIAMETER * 0.87) ** 2;
        for (const b of this.gridMap.values()) {
          const p = gridToPixel(b.row, b.col);
          const dx = x - p.x;
          const dy = y - p.y;
          if (dx * dx + dy * dy <= collideDistSq) {
            hit = true;
            break;
          }
        }
        if (hit) {
          pts.push({ x, y });
          const snap = this.findNearestOpenCell(x, y);
          if (snap) this.cachedSnapPos = gridToPixel(snap.row, snap.col);
          break;
        }
      }
    }

    if (pts.length === 1 || Math.hypot(x - pts[pts.length - 1].x, y - pts[pts.length - 1].y) > 4) {
      pts.push({ x, y });
    }
    this.cachedAimPoints = pts;
  }

  private findNearestOpenCell(x: number, y: number): { row: number; col: number } | null {
    let best: { row: number; col: number } | null = null;
    let bestDist = Infinity;

    const approxRow = Math.max(
      0,
      Math.min(MAX_GRID_ROWS - 1, Math.round((y - ARENA_TOP - BUBBLE_RADIUS) / (BUBBLE_RADIUS * Math.sqrt(3))))
    );

    const minR = Math.max(0, approxRow - 2);
    const maxR = Math.min(MAX_GRID_ROWS - 1, approxRow + 2);

    for (let r = minR; r <= maxR; r++) {
      const cols = getColsForRow(r);
      for (let c = 0; c < cols; c++) {
        if (this.gridMap.has(this.key(r, c))) continue;
        const p = gridToPixel(r, c);
        const d = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (d < bestDist) {
          bestDist = d;
          best = { row: r, col: c };
        }
      }
    }
    return best;
  }

  private triggerWobbleAround(cx: number, cy: number, strength = 1): void {
    const maxDist = BUBBLE_DIAMETER * 3.1;
    for (const b of this.gridMap.values()) {
      const p = gridToPixel(b.row, b.col);
      const d = Math.hypot(p.x - cx, p.y - cy);
      if (d > 0.1 && d < maxDist) {
        const factor = (1 - d / maxDist) * strength;
        b.wobble = Math.max(b.wobble, factor);
        b.wobbleAngle = Math.atan2(p.y - cy, p.x - cx);
        b.wobblePhase = 0;
      }
    }
  }

  private landFlyingBubble(f: FlyingBubble): void {
    this.flying = null;

    if (f.kind === 'fireball') {
      // Final blast at ceiling
      this.triggerExplosion(f.x, f.y, BUBBLE_DIAMETER * 1.9);
      this.dropFloatingBubbles();
      this.postShotChecks();
      return;
    }

    const slot = this.findNearestOpenCell(f.x, f.y);
    if (!slot) {
      this.postShotChecks();
      return;
    }

    const pos = gridToPixel(slot.row, slot.col);
    const placed: GridBubble = {
      row: slot.row,
      col: slot.col,
      kind: f.kind,
      wobble: 0.7,
      wobbleAngle: Math.atan2(f.vy, f.vx),
      wobblePhase: 0,
      spawnScale: 1.18,
      pulsePhase: Math.random() * Math.PI * 2,
    };
    this.gridMap.set(this.key(slot.row, slot.col), placed);
    this.triggerWobbleAround(pos.x, pos.y, 0.85);

    if (f.kind === 'bomb') {
      this.gridMap.delete(this.key(slot.row, slot.col));
      this.triggerExplosion(pos.x, pos.y, BUBBLE_DIAMETER * 2.55);
      this.dropFloatingBubbles();
      this.postShotChecks();
      return;
    }

    if (f.kind === 'rainbow') {
      this.resolveRainbowMatch(slot.row, slot.col);
      this.dropFloatingBubbles();
      this.postShotChecks();
      return;
    }

    // Standard match-3 check (also includes adjacent Rainbow bubbles!)
    const match = this.findMatchCluster(slot.row, slot.col, f.kind);
    if (match.length >= 3) {
      this.combo++;
      soundManager.playPop(this.combo, match.length);
      this.vibrate(20);

      let chainBombs: Array<{ x: number; y: number }> = [];
      for (const b of match) {
        this.gridMap.delete(this.key(b.row, b.col));
        const bp = gridToPixel(b.row, b.col);
        this.spawnPopBurst(bp.x, bp.y, b.kind, 12);
        this.popsThisLevel++;
      }

      // Trigger any adjacent bomb bubbles when matched next to them
      for (const b of match) {
        for (const n of getNeighbors(b.row, b.col)) {
          const nb = this.gridMap.get(this.key(n.row, n.col));
          if (nb && nb.kind === 'bomb') {
            this.gridMap.delete(this.key(n.row, n.col));
            chainBombs.push(gridToPixel(n.row, n.col));
          }
        }
      }

      const basePts = match.length * 100;
      const comboBonus = this.combo > 1 ? (this.combo - 1) * 80 : 0;
      const totalPts = basePts + comboBonus;
      this.addScore(totalPts);

      this.spawnText(
        pos.x,
        pos.y - 8,
        this.combo > 1 ? `+${totalPts} · x${this.combo}!` : `+${totalPts}`,
        this.combo > 1 ? '#fde047' : '#ffffff',
        this.combo > 1 ? 1.15 : 0.95
      );

      for (const cb of chainBombs) {
        this.triggerExplosion(cb.x, cb.y, BUBBLE_DIAMETER * 2.45);
      }

      const dropped = this.dropFloatingBubbles();
      if (dropped >= 5) {
        this.spawnText(LOGICAL_WIDTH / 2, pos.y + 38, `AVALANCHE! +${dropped * 120}`, '#67e8f9', 1.12);
      }
    } else {
      this.combo = 0;
      soundManager.playStick();
      // If placed directly adjacent to a bomb bubble, detonate it gently? Better: pop match triggers bomb.
    }

    // Keep current/next colors valid after pops
    this.sanitizeQueueColors();
    this.postShotChecks();
  }

  private resolveRainbowMatch(row: number, col: number): void {
    const pos = gridToPixel(row, col);
    this.gridMap.delete(this.key(row, col));
    soundManager.playRainbow();
    this.vibrate(28);
    this.combo++;

    // Find the neighbor color with the largest connected cluster
    const colorsTried = new Set<BubbleColor>();
    let bestCluster: GridBubble[] = [];
    for (const n of getNeighbors(row, col)) {
      const nb = this.gridMap.get(this.key(n.row, n.col));
      if (!nb) continue;
      if (nb.kind === 'bomb') {
        const bp = gridToPixel(nb.row, nb.col);
        this.gridMap.delete(this.key(nb.row, nb.col));
        this.triggerExplosion(bp.x, bp.y, BUBBLE_DIAMETER * 2.5);
      } else if (!isSpecial(nb.kind) && !colorsTried.has(nb.kind)) {
        colorsTried.add(nb.kind);
        const cluster = this.findMatchCluster(nb.row, nb.col, nb.kind);
        if (cluster.length > bestCluster.length) {
          bestCluster = cluster;
        }
      }
    }

    // Pop rainbow + best cluster + all immediate neighbors if cluster < 3
    const toPop = new Set<GridBubble>(bestCluster);
    if (toPop.size < 3) {
      for (const n of getNeighbors(row, col)) {
        const nb = this.gridMap.get(this.key(n.row, n.col));
        if (nb) toPop.add(nb);
      }
    }

    this.spawnShockwave(pos.x, pos.y, BUBBLE_DIAMETER * 2.4, '#e879f9', 5);
    this.spawnPopBurst(pos.x, pos.y, 'rainbow', 20);
    for (const b of toPop) {
      this.gridMap.delete(this.key(b.row, b.col));
      const bp = gridToPixel(b.row, b.col);
      this.spawnPopBurst(bp.x, bp.y, b.kind, 10);
      this.popsThisLevel++;
    }
    const pts = (toPop.size + 1) * 120;
    this.addScore(pts);
    this.spawnText(pos.x, pos.y - 10, `PRISM POP +${pts}`, '#f0abfc', 1.15);
    this.sanitizeQueueColors();
  }

  private triggerExplosion(cx: number, cy: number, radius: number): void {
    soundManager.playBomb();
    this.vibrate(45);
    this.shakeTimer = 0.28;
    this.shakeIntensity = 7;
    this.spawnShockwave(cx, cy, radius * 1.1, '#fb923c', 7);
    this.spawnShockwave(cx, cy, radius * 0.72, '#fef08a', 4);
    this.spawnPopBurst(cx, cy, 'bomb', 24);

    let cleared = 0;
    const extraBombs: Array<{ x: number; y: number }> = [];
    for (const [k, b] of Array.from(this.gridMap.entries())) {
      const p = gridToPixel(b.row, b.col);
      if (Math.hypot(p.x - cx, p.y - cy) <= radius) {
        this.gridMap.delete(k);
        this.spawnPopBurst(p.x, p.y, b.kind, 9);
        cleared++;
        this.popsThisLevel++;
        if (b.kind === 'bomb') {
          extraBombs.push(p);
        }
      }
    }
    if (cleared > 0) {
      const pts = cleared * 120 + 100;
      this.addScore(pts);
      this.spawnText(cx, cy - 12, `BOOM! +${pts}`, '#fde047', 1.25);
    }
    this.triggerWobbleAround(cx, cy, 1.3);
    for (const eb of extraBombs) {
      this.triggerExplosion(eb.x, eb.y, BUBBLE_DIAMETER * 2.2);
    }
    this.sanitizeQueueColors();
  }

  private findMatchCluster(startRow: number, startCol: number, color: BubbleColor): GridBubble[] {
    const visited = new Set<string>();
    const result: GridBubble[] = [];
    const queue: Array<{ row: number; col: number }> = [{ row: startRow, col: startCol }];
    visited.add(this.key(startRow, startCol));

    while (queue.length > 0) {
      const cur = queue.shift()!;
      const b = this.gridMap.get(this.key(cur.row, cur.col));
      if (!b) continue;
      if (b.kind !== color && b.kind !== 'rainbow') continue;
      result.push(b);

      for (const n of getNeighbors(cur.row, cur.col)) {
        const nk = this.key(n.row, n.col);
        if (visited.has(nk)) continue;
        const nb = this.gridMap.get(nk);
        if (nb && (nb.kind === color || nb.kind === 'rainbow')) {
          visited.add(nk);
          queue.push(n);
        }
      }
    }
    return result;
  }

  private dropFloatingBubbles(): number {
    const connected = new Set<string>();
    const queue: Array<{ row: number; col: number }> = [];

    for (const b of this.gridMap.values()) {
      if (b.row === 0) {
        const k = this.key(b.row, b.col);
        connected.add(k);
        queue.push({ row: b.row, col: b.col });
      }
    }

    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const n of getNeighbors(cur.row, cur.col)) {
        const nk = this.key(n.row, n.col);
        if (!connected.has(nk) && this.gridMap.has(nk)) {
          connected.add(nk);
          queue.push(n);
        }
      }
    }

    let dropped = 0;
    for (const [k, b] of Array.from(this.gridMap.entries())) {
      if (!connected.has(k)) {
        this.gridMap.delete(k);
        const pos = gridToPixel(b.row, b.col);
        this.falling.push({
          x: pos.x,
          y: pos.y,
          vx: (Math.random() - 0.5) * 180,
          vy: -(90 + Math.random() * 140),
          rotation: 0,
          vRot: (Math.random() - 0.5) * 7,
          kind: b.kind,
          alpha: 1,
          bounced: false,
        });
        dropped++;
        this.popsThisLevel++;
      }
    }

    if (dropped > 0) {
      const dropPts = dropped * 120;
      this.addScore(dropPts);
      soundManager.playDropPlink(dropped);
    }
    return dropped;
  }

  private sanitizeQueueColors(): void {
    if (this.gridMap.size === 0) return;
    const avail = this.getAvailableColors();
    if (!this.armedBooster && !isSpecial(this.currentBubble) && !avail.includes(this.currentBubble)) {
      this.currentBubble = avail[Math.floor(Math.random() * avail.length)];
      this.baseCurrentBubble = this.currentBubble;
    }
    if (!isSpecial(this.nextBubble) && !avail.includes(this.nextBubble)) {
      this.nextBubble = avail[Math.floor(Math.random() * avail.length)];
    }
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.highScoreRef) {
      this.isNewHighScore = true;
    }
  }

  private postShotChecks(): void {
    if (this.gridMap.size === 0) {
      this.status = 'clearing';
      this.clearBonusTimer = 0.08;
      this.clearSettleTimer = 0.45;
      this.spawnConfetti(54);
      this.scheduleHud();
      return;
    }

    if (this.getLowestBubbleY() >= DANGER_Y) {
      this.triggerGameOver('danger');
      return;
    }

    if (this.shotsLeft <= 0) {
      this.triggerGameOver('shots');
      return;
    }

    this.aimDirty = true;
    this.scheduleHud();
  }

  private triggerWin(): void {
    this.status = 'won';
    const stars = this.computeStars(this.score);
    this.coinsEarned = this.levelConfig.coinReward + stars * 15;
    soundManager.playWin();
    this.spawnConfetti(70);
    this.emitHud();
    this.callbacks.onLevelComplete({
      level: this.levelConfig.id,
      score: this.score,
      stars,
      coinsEarned: this.coinsEarned,
      bonusScore: this.bonusScore,
      pops: this.popsThisLevel,
    });
  }

  private triggerGameOver(reason: 'shots' | 'danger'): void {
    this.status = 'lost';
    this.loseReason = reason;
    soundManager.playLose();
    this.emitHud();
    this.callbacks.onGameOver({
      level: this.levelConfig.id,
      score: this.score,
      reason,
    });
  }

  // ===== FX Spawners =====

  private spawnPopBurst(x: number, y: number, kind: BubbleKind, count: number): void {
    const color = this.renderer.getBubbleDataColor(kind);
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: BUBBLE_RADIUS * 0.72,
      color,
      alpha: 0.9,
      life: 0.24,
      maxLife: 0.24,
      gravity: 0,
      shape: 'ring',
      rotation: 0,
      vRot: 0,
    });

    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = 70 + Math.random() * 210;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        size: 3.5 + Math.random() * 4.5,
        color: i % 3 === 0 ? '#ffffff' : color,
        alpha: 1,
        life: 0.38 + Math.random() * 0.28,
        maxLife: 0.66,
        gravity: 340,
        shape: i % 4 === 0 ? 'star' : i % 2 === 0 ? 'spark' : 'circle',
        rotation: a,
        vRot: (Math.random() - 0.5) * 8,
      });
    }
  }

  private spawnShockwave(x: number, y: number, maxRadius: number, color: string, lineWidth = 5): void {
    this.shockwaves.push({
      x,
      y,
      radius: BUBBLE_RADIUS * 0.6,
      maxRadius,
      color,
      alpha: 0.95,
      lineWidth,
    });
  }

  private spawnText(x: number, y: number, text: string, color: string, scale = 1): void {
    const clampedX = Math.max(76, Math.min(LOGICAL_WIDTH - 76, x));
    this.texts.push({
      x: clampedX,
      y,
      vy: -56,
      text,
      color,
      scale,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  private spawnConfetti(count: number): void {
    for (let i = 0; i < count; i++) {
      this.confetti.push({
        x: Math.random() * LOGICAL_WIDTH,
        y: -20 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 140,
        vy: 140 + Math.random() * 210,
        size: 4 + Math.random() * 4.5,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 9,
        shape: i % 3 === 0 ? 'circle' : 'rect',
      });
    }
  }

  // ===== Main Loop =====

  private startLoop(): void {
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      if (this.destroyed) return;
      const dt = Math.min(0.033, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number): void {
    if (this.status === 'paused') return;

    this.time += dt;

    // Keyboard aiming smoothness
    if (this.status === 'playing') {
      const turnSpeed = 1.65;
      if (this.keysHeld.has('left')) {
        this.aimAngle = Math.max(MIN_AIM_ANGLE, this.aimAngle - turnSpeed * dt);
        this.isAimingActive = true;
        this.aimDirty = true;
      }
      if (this.keysHeld.has('right')) {
        this.aimAngle = Math.min(MAX_AIM_ANGLE, this.aimAngle + turnSpeed * dt);
        this.isAimingActive = true;
        this.aimDirty = true;
      }
    }

    // Ambient orbs always gently float
    for (const orb of this.ambientOrbs) {
      orb.y += orb.vy * dt;
      orb.x += (orb.vx + Math.sin(this.time * 0.8 + orb.phase) * 8) * dt;
      if (orb.y < -orb.r) {
        orb.y = LOGICAL_HEIGHT + orb.r;
        orb.x = ARENA_LEFT + Math.random() * (ARENA_RIGHT - ARENA_LEFT);
      }
      if (orb.x < ARENA_LEFT - orb.r) orb.x = ARENA_RIGHT + orb.r;
      if (orb.x > ARENA_RIGHT + orb.r) orb.x = ARENA_LEFT - orb.r;
    }

    // Springs & decays
    this.recoil = Math.max(0, this.recoil - dt * 6.5);
    this.swapAnim = Math.max(0, this.swapAnim - dt * 4.5);
    this.wallFlashLeft = Math.max(0, this.wallFlashLeft - dt * 3.5);
    this.wallFlashRight = Math.max(0, this.wallFlashRight - dt * 3.5);

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    // Bubble wobble & spawn scale animation
    for (const b of this.gridMap.values()) {
      if (b.spawnScale !== 1) {
        b.spawnScale += (1 - b.spawnScale) * Math.min(1, dt * 13);
        if (Math.abs(b.spawnScale - 1) < 0.005) b.spawnScale = 1;
      }
      if (b.wobble > 0) {
        b.wobblePhase += dt * 28;
        b.wobble = Math.max(0, b.wobble - dt * 2.8);
      }
    }

    // Flying projectile physics (sub-stepped for zero tunneling!)
    if (this.flying) {
      const f = this.flying;
      const subSteps = 4;
      const sdt = dt / subSteps;

      for (let s = 0; s < subSteps; s++) {
        if (!this.flying) break;
        f.x += f.vx * sdt;
        f.y += f.vy * sdt;

        // Left wall bounce
        if (f.x - BUBBLE_RADIUS < ARENA_LEFT) {
          f.x = ARENA_LEFT + BUBBLE_RADIUS;
          f.vx = Math.abs(f.vx);
          this.wallFlashLeft = 1;
          soundManager.playBounce();
          this.spawnPopBurst(ARENA_LEFT + 2, f.y, f.kind, 4);
        } else if (f.x + BUBBLE_RADIUS > ARENA_RIGHT) {
          f.x = ARENA_RIGHT - BUBBLE_RADIUS;
          f.vx = -Math.abs(f.vx);
          this.wallFlashRight = 1;
          soundManager.playBounce();
          this.spawnPopBurst(ARENA_RIGHT - 2, f.y, f.kind, 4);
        }

        // Fireball pierces & incinerates bubbles along its path!
        if (f.kind === 'fireball') {
          for (const [k, b] of Array.from(this.gridMap.entries())) {
            const p = gridToPixel(b.row, b.col);
            if (Math.hypot(f.x - p.x, f.y - p.y) <= BUBBLE_DIAMETER * 0.98) {
              this.gridMap.delete(k);
              this.spawnPopBurst(p.x, p.y, 'fireball', 10);
              this.addScore(130);
              this.popsThisLevel++;
              this.shakeTimer = 0.08;
              this.shakeIntensity = 3;
            }
          }
          if (f.y - BUBBLE_RADIUS <= ARENA_TOP) {
            f.y = ARENA_TOP + BUBBLE_RADIUS;
            this.landFlyingBubble(f);
            break;
          }
        } else {
          // Normal / Bomb / Rainbow collision
          if (f.y - BUBBLE_RADIUS <= ARENA_TOP) {
            f.y = ARENA_TOP + BUBBLE_RADIUS;
            this.landFlyingBubble(f);
            break;
          }

          const collideSq = (BUBBLE_DIAMETER * 0.87) ** 2;
          let hit = false;
          for (const b of this.gridMap.values()) {
            const p = gridToPixel(b.row, b.col);
            const dx = f.x - p.x;
            const dy = f.y - p.y;
            if (dx * dx + dy * dy <= collideSq) {
              hit = true;
              break;
            }
          }
          if (hit) {
            this.landFlyingBubble(f);
            break;
          }
        }
      }

      if (this.flying) {
        f.trail.push({ x: f.x, y: f.y, alpha: 1 });
        if (f.trail.length > 10) f.trail.shift();
        for (const t of f.trail) t.alpha *= 0.86;
      }
    }

    // Falling bubbles with gravity & subtle bounce off bottom edge
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const fb = this.falling[i];
      fb.vy += 920 * dt;
      fb.x += fb.vx * dt;
      fb.y += fb.vy * dt;
      fb.rotation += fb.vRot * dt;

      if (fb.x < ARENA_LEFT + BUBBLE_RADIUS) {
        fb.x = ARENA_LEFT + BUBBLE_RADIUS;
        fb.vx = Math.abs(fb.vx) * 0.7;
      } else if (fb.x > ARENA_RIGHT - BUBBLE_RADIUS) {
        fb.x = ARENA_RIGHT - BUBBLE_RADIUS;
        fb.vx = -Math.abs(fb.vx) * 0.7;
      }

      if (!fb.bounced && fb.y >= LOGICAL_HEIGHT - 24) {
        fb.y = LOGICAL_HEIGHT - 24;
        fb.vy = -Math.abs(fb.vy) * 0.42;
        fb.bounced = true;
        this.spawnPopBurst(fb.x, fb.y, fb.kind, 6);
        soundManager.playDropPlink(i);
      } else if (fb.bounced) {
        fb.alpha -= dt * 2.1;
      }

      if (fb.alpha <= 0 || fb.y > LOGICAL_HEIGHT + 60) {
        this.falling.splice(i, 1);
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (pt.shape === 'ring') {
        pt.size += dt * 115;
        pt.alpha = pt.life / pt.maxLife;
      } else {
        pt.vy += pt.gravity * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.rotation += pt.vRot * dt;
        pt.alpha = Math.min(1, (pt.life / pt.maxLife) * 1.2);
      }
    }

    // Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 11) + 90 * dt;
      sw.alpha -= dt * 2.6;
      if (sw.alpha <= 0 || sw.radius >= sw.maxRadius) {
        this.shockwaves.splice(i, 1);
      }
    }

    // Floating score texts
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const ft = this.texts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      ft.vy *= 0.96;
      if (ft.life <= 0) this.texts.splice(i, 1);
    }

    // Confetti
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const cf = this.confetti[i];
      cf.x += cf.vx * dt + Math.sin(this.time * 4 + i) * 18 * dt;
      cf.y += cf.vy * dt;
      cf.rotation += cf.vRot * dt;
      if (cf.y > LOGICAL_HEIGHT + 30) {
        if (this.status === 'won') {
          cf.y = -20;
          cf.x = Math.random() * LOGICAL_WIDTH;
        } else {
          this.confetti.splice(i, 1);
        }
      }
    }

    // Victory remaining-shots bonus fireworks sequence!
    if (this.status === 'clearing') {
      if (this.shotsLeft > 0) {
        this.clearBonusTimer -= dt;
        if (this.clearBonusTimer <= 0) {
          this.clearBonusTimer = 0.09;
          this.shotsLeft--;
          const pts = 250;
          this.bonusScore += pts;
          this.addScore(pts);
          const bx = ARENA_LEFT + 50 + Math.random() * (ARENA_RIGHT - ARENA_LEFT - 100);
          const by = 140 + Math.random() * 240;
          const colors: BubbleColor[] = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];
          this.spawnPopBurst(bx, by, colors[this.shotsLeft % colors.length], 10);
          this.spawnText(bx, by, `+${pts}`, '#fde047', 0.95);
          soundManager.playPop(Math.min(7, (this.shotsLeft % 6) + 2), 1);
          this.scheduleHud();
        }
      } else {
        this.clearSettleTimer -= dt;
        if (this.clearSettleTimer <= 0 && this.falling.length === 0) {
          this.triggerWin();
        }
      }
    }

    if (this.aimDirty) {
      this.computeAimTrajectory();
    }

    if (this.hudEmitPending) {
      this.emitHud();
    }
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const width = this.canvas.width / this.dpr;
    const height = this.canvas.height / this.dpr;
    ctx.clearRect(0, 0, width, height);

    ctx.save();
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);

    const shakeMag = this.shakeTimer > 0 ? this.shakeIntensity * (this.shakeTimer / 0.28) : 0;
    const shakeX = shakeMag > 0 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
    const shakeY = shakeMag > 0 ? (Math.random() - 0.5) * shakeMag * 2 : 0;

    this.renderer.render(ctx, {
      time: this.time,
      grid: Array.from(this.gridMap.values()),
      flying: this.flying,
      falling: this.falling,
      particles: this.particles,
      shockwaves: this.shockwaves,
      texts: this.texts,
      confetti: this.confetti,
      ambientOrbs: this.ambientOrbs,
      aimAngle: this.aimAngle,
      aimPoints: this.cachedAimPoints,
      aimSnapPos: this.cachedSnapPos,
      showAim: this.aimAssist && this.status === 'playing' && !this.flying,
      isAimingActive: this.isAimingActive,
      currentBubble: this.currentBubble,
      nextBubble: this.nextBubble,
      shotsLeft: this.shotsLeft,
      recoil: this.recoil,
      shakeX,
      shakeY,
      dangerRatio: this.getDangerRatio(),
      skinId: this.skinId,
      stageId: this.stageId,
      colorblindIcons: this.colorblindIcons,
      wallFlashLeft: this.wallFlashLeft,
      wallFlashRight: this.wallFlashRight,
      swapAnim: this.swapAnim,
    });

    ctx.restore();
  }
}
