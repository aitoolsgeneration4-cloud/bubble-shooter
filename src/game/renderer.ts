import {
  ALL_COLORS,
  ARENA_LEFT,
  ARENA_RIGHT,
  ARENA_TOP,
  BUBBLE_PALETTES,
  BUBBLE_RADIUS,
  CANNON_SKINS,
  DANGER_Y,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  SHOOTER_X,
  SHOOTER_Y,
  getStageById,
  gridToPixel,
} from './constants';
import type {
  BubbleColor,
  BubbleKind,
  CannonSkin,
  CannonSkinId,
  ConfettiPiece,
  FallingBubble,
  FloatingText,
  FlyingBubble,
  GridBubble,
  Particle,
  Shockwave,
  StageId,
  StageTheme,
} from './types';

export interface AimPoint {
  x: number;
  y: number;
}

export interface AmbientOrb {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  hue: string;
  phase: number;
}

export interface RenderState {
  time: number;
  grid: GridBubble[];
  flying: FlyingBubble | null;
  falling: FallingBubble[];
  particles: Particle[];
  shockwaves: Shockwave[];
  texts: FloatingText[];
  confetti: ConfettiPiece[];
  ambientOrbs: AmbientOrb[];
  aimAngle: number;
  aimPoints: AimPoint[];
  aimSnapPos: { x: number; y: number } | null;
  showAim: boolean;
  isAimingActive: boolean;
  currentBubble: BubbleKind;
  nextBubble: BubbleKind;
  shotsLeft: number;
  recoil: number;
  shakeX: number;
  shakeY: number;
  dangerRatio: number;
  skinId: CannonSkinId;
  stageId: StageId;
  colorblindIcons: boolean;
  wallFlashLeft: number;
  wallFlashRight: number;
  swapAnim: number;
}

const SPRITE_SIZE = 128;
const SPRITE_RADIUS = 50; // Leaves room for soft outer glow inside 128x128 sprite

export class BubbleRenderer {
  private sprites = new Map<string, HTMLCanvasElement>();
  private initialized = false;

  public ensureSprites(): void {
    if (this.initialized || typeof document === 'undefined') return;
    this.initialized = true;
    for (const color of ALL_COLORS) {
      this.sprites.set(`${color}_0`, this.createColorSprite(color, false));
      this.sprites.set(`${color}_1`, this.createColorSprite(color, true));
    }
    this.sprites.set('bomb_0', this.createBombSprite());
    this.sprites.set('bomb_1', this.createBombSprite());
    this.sprites.set('rainbow_0', this.createRainbowSprite());
    this.sprites.set('rainbow_1', this.createRainbowSprite());
    this.sprites.set('fireball_0', this.createFireballSprite());
    this.sprites.set('fireball_1', this.createFireballSprite());
  }

  private createCanvas(): { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
    const c = document.createElement('canvas');
    c.width = SPRITE_SIZE;
    c.height = SPRITE_SIZE;
    const ctx = c.getContext('2d')!;
    return { c, ctx };
  }

  private createColorSprite(color: BubbleColor, withIcon: boolean): HTMLCanvasElement {
    const { c, ctx } = this.createCanvas();
    const cx = SPRITE_SIZE / 2;
    const cy = SPRITE_SIZE / 2;
    const r = SPRITE_RADIUS;
    const p = BUBBLE_PALETTES[color];

    // Subtle soft ambient drop shadow / outer glow
    const outer = ctx.createRadialGradient(cx, cy + 4, r * 0.65, cx, cy + 4, r * 1.18);
    outer.addColorStop(0, p.glow);
    outer.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.arc(cx, cy + 4, r * 1.18, 0, Math.PI * 2);
    ctx.fill();

    // Base 3D sphere radial gradient
    const base = ctx.createRadialGradient(cx - r * 0.32, cy - r * 0.36, r * 0.08, cx, cy, r);
    base.addColorStop(0, '#ffffff');
    base.addColorStop(0.18, p.highlight);
    base.addColorStop(0.55, p.mid);
    base.addColorStop(0.88, p.deep);
    base.addColorStop(1, '#120b24');
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Inner subsurface bounce light near bottom
    const bounce = ctx.createRadialGradient(cx + r * 0.14, cy + r * 0.52, 0, cx + r * 0.14, cy + r * 0.45, r * 0.65);
    bounce.addColorStop(0, p.rim);
    bounce.addColorStop(0.55, 'rgba(255,255,255,0.08)');
    bounce.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.globalAlpha = 0.52;
    ctx.fillStyle = bounce;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle crisp glass rim stroke
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
    ctx.stroke();

    // Colorblind-friendly carved inner emblem
    if (withIcon) {
      this.drawInnerEmblem(ctx, cx, cy + 2, r * 0.34, color);
    }

    // Primary glossy specular highlight crescent (top-left)
    ctx.save();
    ctx.translate(cx - r * 0.34, cy - r * 0.38);
    ctx.rotate(-0.62);
    const spec = ctx.createLinearGradient(0, -14, 0, 14);
    spec.addColorStop(0, 'rgba(255,255,255,0.94)');
    spec.addColorStop(1, 'rgba(255,255,255,0.18)');
    ctx.fillStyle = spec;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.32, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Secondary pinpoint dot highlight
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(cx - r * 0.54, cy - r * 0.08, r * 0.085, 0, Math.PI * 2);
    ctx.fill();

    // Bottom right crisp glass caustic arc
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.82, Math.PI * 0.16, Math.PI * 0.44);
    ctx.stroke();

    return c;
  }

  private drawInnerEmblem(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    s: number,
    color: BubbleColor
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    switch (color) {
      case 'red': {
        // Heart
        ctx.moveTo(0, s * 0.82);
        ctx.bezierCurveTo(-s * 1.1, s * 0.1, -s * 0.95, -s * 0.85, 0, -s * 0.25);
        ctx.bezierCurveTo(s * 0.95, -s * 0.85, s * 1.1, s * 0.1, 0, s * 0.82);
        break;
      }
      case 'blue': {
        // Teardrop
        ctx.moveTo(0, -s * 0.92);
        ctx.bezierCurveTo(s * 0.85, s * 0.1, s * 0.78, s * 0.85, 0, s * 0.85);
        ctx.bezierCurveTo(-s * 0.78, s * 0.85, -s * 0.85, s * 0.1, 0, -s * 0.92);
        break;
      }
      case 'green': {
        // Leaf
        ctx.moveTo(0, -s * 0.9);
        ctx.quadraticCurveTo(s * 0.95, -s * 0.1, 0, s * 0.9);
        ctx.quadraticCurveTo(-s * 0.95, -s * 0.1, 0, -s * 0.9);
        break;
      }
      case 'yellow': {
        // 5-point star
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 === 0 ? s * 0.98 : s * 0.44;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        break;
      }
      case 'purple': {
        // Diamond
        ctx.moveTo(0, -s * 0.92);
        ctx.lineTo(s * 0.78, 0);
        ctx.lineTo(0, s * 0.92);
        ctx.lineTo(-s * 0.78, 0);
        ctx.closePath();
        break;
      }
      case 'orange': {
        // Triangle crest
        ctx.moveTo(0, -s * 0.88);
        ctx.lineTo(s * 0.88, s * 0.68);
        ctx.lineTo(-s * 0.88, s * 0.68);
        ctx.closePath();
        break;
      }
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private createBombSprite(): HTMLCanvasElement {
    const { c, ctx } = this.createCanvas();
    const cx = SPRITE_SIZE / 2;
    const cy = SPRITE_SIZE / 2;
    const r = SPRITE_RADIUS;

    // Fiery halo
    const halo = ctx.createRadialGradient(cx, cy, r * 0.72, cx, cy, r * 1.2);
    halo.addColorStop(0, 'rgba(255, 110, 28, 0.78)');
    halo.addColorStop(1, 'rgba(255, 60, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Dark obsidian metallic body
    const base = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.32, r * 0.1, cx, cy, r);
    base.addColorStop(0, '#64748b');
    base.addColorStop(0.28, '#262d3d');
    base.addColorStop(0.75, '#0f172a');
    base.addColorStop(1, '#020617');
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Hazard glowing rim ring
    ctx.strokeStyle = '#ff6b2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 3, 0, Math.PI * 2);
    ctx.stroke();

    // Brass cap & fuse spark
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.roundRect(cx - 12, cy - r - 6, 24, 15, 5);
    ctx.fill();

    // Inner glowing blast core icon
    const core = ctx.createRadialGradient(cx, cy + 4, 2, cx, cy + 4, 24);
    core.addColorStop(0, '#fef08a');
    core.addColorStop(0.45, '#f97316');
    core.addColorStop(1, 'rgba(239,68,68,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 24, 0, Math.PI * 2);
    ctx.fill();

    // Star burst inside bomb
    ctx.fillStyle = '#fff7ed';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? 18 : 7;
      const a = (i * Math.PI) / 4;
      if (i === 0) ctx.moveTo(cx + Math.cos(a) * rad, cy + 4 + Math.sin(a) * rad);
      else ctx.lineTo(cx + Math.cos(a) * rad, cy + 4 + Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();

    // Specular shine
    ctx.save();
    ctx.translate(cx - r * 0.35, cy - r * 0.35);
    ctx.rotate(-0.62);
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    return c;
  }

  private createRainbowSprite(): HTMLCanvasElement {
    const { c, ctx } = this.createCanvas();
    const cx = SPRITE_SIZE / 2;
    const cy = SPRITE_SIZE / 2;
    const r = SPRITE_RADIUS;

    // Soft prismatic glow
    const halo = ctx.createRadialGradient(cx, cy, r * 0.72, cx, cy, r * 1.2);
    halo.addColorStop(0, 'rgba(196, 181, 253, 0.78)');
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Clip sphere
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    const segs = ['#ff3468', '#ff7426', '#ffc619', '#19d678', '#239aff', '#b147ff'];
    for (let i = 0; i < segs.length; i++) {
      const a0 = (i * Math.PI * 2) / segs.length;
      const a1 = ((i + 1) * Math.PI * 2) / segs.length + 0.04;
      ctx.fillStyle = segs[i];
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r * 1.15, a0, a1);
      ctx.closePath();
      ctx.fill();
    }

    // Center white prism pearl
    const pearl = ctx.createRadialGradient(cx - 10, cy - 12, 2, cx, cy, r);
    pearl.addColorStop(0, 'rgba(255,255,255,0.92)');
    pearl.addColorStop(0.28, 'rgba(255,255,255,0.22)');
    pearl.addColorStop(0.8, 'rgba(15,23,42,0.08)');
    pearl.addColorStop(1, 'rgba(15,23,42,0.45)');
    ctx.fillStyle = pearl;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.restore();

    // White prism star center
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? 18 : 6;
      const a = (i * Math.PI) / 4;
      if (i === 0) ctx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
      else ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();

    // Crisp rim
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
    ctx.stroke();

    // Gloss highlight
    ctx.save();
    ctx.translate(cx - r * 0.34, cy - r * 0.36);
    ctx.rotate(-0.62);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    return c;
  }

  private createFireballSprite(): HTMLCanvasElement {
    const { c, ctx } = this.createCanvas();
    const cx = SPRITE_SIZE / 2;
    const cy = SPRITE_SIZE / 2;
    const r = SPRITE_RADIUS;

    const halo = ctx.createRadialGradient(cx, cy, r * 0.55, cx, cy, r * 1.24);
    halo.addColorStop(0, 'rgba(255, 224, 92, 0.92)');
    halo.addColorStop(0.5, 'rgba(255, 92, 16, 0.7)');
    halo.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.24, 0, Math.PI * 2);
    ctx.fill();

    const core = ctx.createRadialGradient(cx - 10, cy - 10, 4, cx, cy, r);
    core.addColorStop(0, '#fffef2');
    core.addColorStop(0.32, '#fde047');
    core.addColorStop(0.68, '#f97316');
    core.addColorStop(1, '#b91c1c');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Flame inner tongues
    ctx.fillStyle = 'rgba(255, 255, 240, 0.85)';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.56);
    ctx.bezierCurveTo(cx + r * 0.45, cy - r * 0.1, cx + r * 0.45, cy + r * 0.5, cx, cy + r * 0.56);
    ctx.bezierCurveTo(cx - r * 0.45, cy + r * 0.5, cx - r * 0.45, cy - r * 0.1, cx, cy - r * 0.56);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 246, 179, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    ctx.stroke();

    return c;
  }

  private getSprite(kind: BubbleKind, withIcon: boolean): HTMLCanvasElement {
    return (
      this.sprites.get(`${kind}_${withIcon ? 1 : 0}`) ||
      this.sprites.get('blue_0')!
    );
  }

  public getBubbleDataColor(kind: BubbleKind): string {
    if (kind === 'bomb') return '#ff6b2b';
    if (kind === 'rainbow') return '#ffffff';
    if (kind === 'fireball') return '#fde047';
    return BUBBLE_PALETTES[kind].particle;
  }

  public render(ctx: CanvasRenderingContext2D, state: RenderState): void {
    this.ensureSprites();
    const skin = CANNON_SKINS.find((s) => s.id === state.skinId) || CANNON_SKINS[0];
    const stage = getStageById(state.stageId);

    ctx.save();
    ctx.translate(state.shakeX, state.shakeY);

    // 1. Arena backdrop & light rays
    this.drawArenaBackground(ctx, state, stage);

    // 2. Danger warning line
    this.drawDangerLine(ctx, state.time, state.dangerRatio);

    // 3. Aiming guide & target preview ring (behind cannon & bubbles)
    if (state.showAim && state.aimPoints.length > 1) {
      this.drawAimGuide(ctx, state);
    }

    // 4. Grid bubbles
    const drawRadiusScale = (BUBBLE_RADIUS / SPRITE_RADIUS) * (SPRITE_SIZE / 2);
    for (const b of state.grid) {
      const pos = gridToPixel(b.row, b.col);
      let ox = 0;
      let oy = 0;
      if (b.wobble > 0.01) {
        const mag = b.wobble * 4.5 * Math.sin(b.wobblePhase);
        ox = Math.cos(b.wobbleAngle) * mag;
        oy = Math.sin(b.wobbleAngle) * mag;
      }

      const scale =
        b.spawnScale *
        (b.kind === 'bomb'
          ? 1 + Math.sin(state.time * 6 + b.pulsePhase) * 0.055
          : b.kind === 'rainbow'
            ? 1 + Math.sin(state.time * 4 + b.pulsePhase) * 0.04
            : 1);

      const sprite = this.getSprite(b.kind, state.colorblindIcons);
      const drawSize = drawRadiusScale * 2 * scale;

      ctx.save();
      ctx.translate(pos.x + ox, pos.y + oy);
      if (b.kind === 'rainbow') {
        ctx.rotate(state.time * 1.4 + b.pulsePhase);
      } else if (b.kind === 'fireball') {
        ctx.rotate(-state.time * 2.2 + b.pulsePhase);
      }
      ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);

      // Fuse spark for bomb bubbles
      if (b.kind === 'bomb') {
        const sparkA = 0.55 + 0.45 * Math.sin(state.time * 16 + b.pulsePhase);
        ctx.fillStyle = `rgba(255, 240, 120, ${sparkA})`;
        ctx.beginPath();
        ctx.arc(0, -BUBBLE_RADIUS - 2, 3.5 + sparkA * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 5. Falling detached bubbles
    for (const fb of state.falling) {
      const sprite = this.getSprite(fb.kind, state.colorblindIcons);
      const drawSize = drawRadiusScale * 2;
      ctx.save();
      ctx.globalAlpha = fb.alpha;
      ctx.translate(fb.x, fb.y);
      ctx.rotate(fb.rotation);
      ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      ctx.restore();
    }

    // 6. Shockwaves
    for (const sw of state.shockwaves) {
      ctx.save();
      ctx.globalAlpha = sw.alpha;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = sw.lineWidth;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 7. Flying projectile bubble + motion trail
    if (state.flying) {
      const f = state.flying;
      const trailCol = this.getBubbleDataColor(f.kind);
      for (let i = 0; i < f.trail.length; i++) {
        const t = f.trail[i];
        const frac = (i + 1) / f.trail.length;
        ctx.save();
        ctx.globalAlpha = t.alpha * 0.48 * frac;
        ctx.fillStyle = trailCol;
        ctx.beginPath();
        ctx.arc(t.x, t.y, BUBBLE_RADIUS * (0.28 + frac * 0.56), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const sprite = this.getSprite(f.kind, state.colorblindIcons);
      const drawSize = drawRadiusScale * 2 * 1.04;
      ctx.save();
      ctx.translate(f.x, f.y);
      if (f.kind === 'rainbow' || f.kind === 'fireball') {
        ctx.rotate(state.time * 8);
      }
      ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      ctx.restore();
    }

    // 8. Shooter pedestal & rotating cannon
    this.drawShooterCannon(ctx, state, skin, drawRadiusScale);

    // 9. Popping particles
    for (const pt of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.alpha);
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rotation);
      if (pt.shape === 'ring') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.shape === 'star') {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const rad = i % 2 === 0 ? pt.size : pt.size * 0.42;
          const a = (i * Math.PI) / 4;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
      } else if (pt.shape === 'spark') {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size * 1.8, pt.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 10. Floating score & combo text
    for (const ft of state.texts) {
      const progress = 1 - ft.life / ft.maxLife;
      const alpha = progress < 0.7 ? 1 : 1 - (progress - 0.7) / 0.3;
      const pop = progress < 0.16 ? 0.65 + (progress / 0.16) * 0.5 : 1.05;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(ft.x, ft.y);
      ctx.scale(ft.scale * pop, ft.scale * pop);
      ctx.font = '800 20px ui-rounded, "SF Pro Rounded", "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = 'rgba(8, 12, 34, 0.85)';
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }

    // 11. Victory Confetti
    for (const cf of state.confetti) {
      ctx.save();
      ctx.translate(cf.x, cf.y);
      ctx.rotate(cf.rotation);
      ctx.fillStyle = cf.color;
      if (cf.shape === 'rect') {
        ctx.fillRect(-cf.size, -cf.size * 0.5, cf.size * 2, cf.size);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, cf.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 12. Subtle arena frame border overlay
    this.drawArenaWalls(ctx, state.wallFlashLeft, state.wallFlashRight, stage);

    ctx.restore();
  }

  private drawArenaBackground(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    stage: StageTheme
  ): void {
    // Stage-themed rounded glass arena well
    const bg = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    bg.addColorStop(0, stage.arenaTop);
    bg.addColorStop(0.45, stage.arenaMid);
    bg.addColorStop(0.82, stage.arenaLow);
    bg.addColorStop(1, stage.arenaFloor);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(ARENA_LEFT, ARENA_TOP, ARENA_RIGHT - ARENA_LEFT, LOGICAL_HEIGHT - ARENA_TOP - 8, 22);
    ctx.fill();

    // Clip inner ambient light effects
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(ARENA_LEFT, ARENA_TOP, ARENA_RIGHT - ARENA_LEFT, LOGICAL_HEIGHT - ARENA_TOP - 8, 22);
    ctx.clip();

    // Soft caustic / aurora light rays from top
    const rayAlpha = 0.06 + 0.024 * Math.sin(state.time * 0.9);
    for (let i = 0; i < 4; i++) {
      const rx = 80 + i * 95 + Math.sin(state.time * 0.5 + i) * 16;
      const grad = ctx.createLinearGradient(rx, 0, rx + 50, LOGICAL_HEIGHT * 0.72);
      grad.addColorStop(0, `rgba(${stage.rayColor}, ${rayAlpha * 1.75})`);
      grad.addColorStop(1, `rgba(${stage.rayColor}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(rx - 22, ARENA_TOP);
      ctx.lineTo(rx + 26, ARENA_TOP);
      ctx.lineTo(rx + 92, LOGICAL_HEIGHT * 0.75);
      ctx.lineTo(rx - 8, LOGICAL_HEIGHT * 0.75);
      ctx.closePath();
      ctx.fill();
    }

    // Extra subtle starlight twinkle dots for Twilight, Crystal, and Galaxy stages
    if (stage.id === 'galaxy' || stage.id === 'twilight' || stage.id === 'crystal') {
      for (let i = 0; i < 16; i++) {
        const sx = ARENA_LEFT + ((i * 73 + 29) % (ARENA_RIGHT - ARENA_LEFT));
        const sy = ARENA_TOP + ((i * 107 + 41) % (LOGICAL_HEIGHT - 160));
        const tw = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(state.time * 2.2 + i * 1.7));
        ctx.fillStyle = `rgba(${stage.rayColor}, ${tw})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.4 + (i % 3) * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Drifting ambient translucent bubbles tinted by stage palette
    for (let i = 0; i < state.ambientOrbs.length; i++) {
      const orb = state.ambientOrbs[i];
      const hue = stage.orbHues[i % stage.orbHues.length];
      ctx.save();
      ctx.globalAlpha = orb.alpha;
      const og = ctx.createRadialGradient(orb.x - orb.r * 0.3, orb.y - orb.r * 0.3, 1, orb.x, orb.y, orb.r);
      og.addColorStop(0, 'rgba(255,255,255,0.65)');
      og.addColorStop(0.55, hue);
      og.addColorStop(1, 'rgba(255,255,255,0.02)');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Subtle top ceiling rail shine
    const topBar = ctx.createLinearGradient(0, ARENA_TOP, 0, ARENA_TOP + 10);
    topBar.addColorStop(0, `rgba(${stage.rayColor}, 0.38)`);
    topBar.addColorStop(1, `rgba(${stage.rayColor}, 0)`);
    ctx.fillStyle = topBar;
    ctx.fillRect(ARENA_LEFT, ARENA_TOP, ARENA_RIGHT - ARENA_LEFT, 10);

    // Subtle floor glow under cannon
    const floorGlow = ctx.createRadialGradient(SHOOTER_X, SHOOTER_Y + 24, 12, SHOOTER_X, SHOOTER_Y + 24, 175);
    floorGlow.addColorStop(0, stage.floorGlow);
    floorGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = floorGlow;
    ctx.beginPath();
    ctx.arc(SHOOTER_X, SHOOTER_Y + 24, 175, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawArenaWalls(
    ctx: CanvasRenderingContext2D,
    flashLeft: number,
    flashRight: number,
    stage: StageTheme
  ): void {
    // Crisp glass outer stroke matching stage accent
    ctx.strokeStyle = stage.wallStroke;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(ARENA_LEFT, ARENA_TOP, ARENA_RIGHT - ARENA_LEFT, LOGICAL_HEIGHT - ARENA_TOP - 8, 22);
    ctx.stroke();

    // Wall bounce glow feedback
    if (flashLeft > 0.02) {
      const g = ctx.createLinearGradient(ARENA_LEFT, 0, ARENA_LEFT + 34, 0);
      g.addColorStop(0, `rgba(125, 211, 252, ${flashLeft * 0.72})`);
      g.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(ARENA_LEFT, ARENA_TOP + 22, 34, LOGICAL_HEIGHT - 60);
    }
    if (flashRight > 0.02) {
      const g = ctx.createLinearGradient(ARENA_RIGHT, 0, ARENA_RIGHT - 34, 0);
      g.addColorStop(0, `rgba(125, 211, 252, ${flashRight * 0.72})`);
      g.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(ARENA_RIGHT - 34, ARENA_TOP + 22, 34, LOGICAL_HEIGHT - 60);
    }
  }

  private drawDangerLine(ctx: CanvasRenderingContext2D, time: number, dangerRatio: number): void {
    const pulse = dangerRatio > 0.65 ? 0.5 + 0.5 * Math.sin(time * 8) : 0;
    const alpha = 0.2 + dangerRatio * 0.45 + pulse * 0.25;
    ctx.save();
    ctx.strokeStyle = dangerRatio > 0.65 ? `rgba(255, 84, 112, ${alpha})` : `rgba(186, 204, 255, ${alpha * 0.7})`;
    ctx.lineWidth = dangerRatio > 0.65 ? 2.4 : 1.5;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(ARENA_LEFT + 12, DANGER_Y + BUBBLE_RADIUS);
    ctx.lineTo(ARENA_RIGHT - 12, DANGER_Y + BUBBLE_RADIUS);
    ctx.stroke();
    ctx.restore();
  }

  private drawAimGuide(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const color = this.getBubbleDataColor(state.currentBubble);
    const pts = state.aimPoints;
    const spacing = 19;
    const animOffset = (state.time * 42) % spacing;

    ctx.save();
    let distAcc = animOffset;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const segLen = Math.hypot(b.x - a.x, b.y - a.y);
      if (segLen < 0.001) continue;
      const ux = (b.x - a.x) / segLen;
      const uy = (b.y - a.y) / segLen;
      let d = distAcc;
      while (d < segLen) {
        const px = a.x + ux * d;
        const py = a.y + uy * d;
        // Skip dots overlapping cannon barrel
        if (Math.hypot(px - SHOOTER_X, py - SHOOTER_Y) > 48) {
          const alpha = state.isAimingActive ? 0.92 : 0.52;
          ctx.fillStyle = color;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(px, py, state.isAimingActive ? 4.4 : 3.4, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.globalAlpha = alpha * 0.7;
          ctx.beginPath();
          ctx.arc(px - 1, py - 1, state.isAimingActive ? 1.8 : 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
        d += spacing;
      }
      distAcc = d - segLen;
    }

    // Target predicted snap ring
    if (state.aimSnapPos) {
      const pulse = 1 + Math.sin(state.time * 7) * 0.08;
      ctx.globalAlpha = state.isAimingActive ? 0.72 : 0.32;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(state.aimSnapPos.x, state.aimSnapPos.y, BUBBLE_RADIUS * 0.92 * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawShooterCannon(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    skin: CannonSkin,
    drawRadiusScale: number
  ): void {
    // Grounded curved shooter deck
    ctx.save();
    ctx.strokeStyle = 'rgba(165, 198, 255, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(SHOOTER_X, SHOOTER_Y + 34, 92, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();

    // Base pedestal shadow
    const baseShadow = ctx.createRadialGradient(SHOOTER_X, SHOOTER_Y + 12, 8, SHOOTER_X, SHOOTER_Y + 12, 54);
    baseShadow.addColorStop(0, skin.glow);
    baseShadow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = baseShadow;
    ctx.beginPath();
    ctx.arc(SHOOTER_X, SHOOTER_Y + 12, 54, 0, Math.PI * 2);
    ctx.fill();

    // Rotating cannon barrel
    ctx.save();
    ctx.translate(SHOOTER_X, SHOOTER_Y);
    ctx.rotate(state.aimAngle + Math.PI / 2);
    const recoilY = state.recoil * 11;

    // Barrel body
    const barrelGrad = ctx.createLinearGradient(-18, -56 + recoilY, 18, -56 + recoilY);
    barrelGrad.addColorStop(0, skin.barrelDark);
    barrelGrad.addColorStop(0.28, skin.barrelTop);
    barrelGrad.addColorStop(0.55, skin.barrelMid);
    barrelGrad.addColorStop(1, skin.barrelDark);
    ctx.fillStyle = barrelGrad;
    ctx.beginPath();
    ctx.roundRect(-16, -54 + recoilY, 32, 52, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Barrel muzzle ring
    ctx.fillStyle = skin.barrelTop;
    ctx.beginPath();
    ctx.roundRect(-20, -58 + recoilY, 40, 12, 6);
    ctx.fill();
    ctx.strokeStyle = skin.barrelDark;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Glowing accent energy strip
    ctx.fillStyle = skin.accent;
    ctx.beginPath();
    ctx.roundRect(-5, -38 + recoilY, 10, 22, 5);
    ctx.fill();
    ctx.restore();

    // Cannon circular hub dome
    const hubGrad = ctx.createRadialGradient(SHOOTER_X - 8, SHOOTER_Y - 8, 4, SHOOTER_X, SHOOTER_Y, 36);
    hubGrad.addColorStop(0, '#475569');
    hubGrad.addColorStop(0.45, skin.baseColor);
    hubGrad.addColorStop(1, '#090d24');
    ctx.fillStyle = hubGrad;
    ctx.beginPath();
    ctx.arc(SHOOTER_X, SHOOTER_Y, 34, 0, Math.PI * 2);
    ctx.fill();

    // Metallic rim ring around hub
    ctx.strokeStyle = skin.barrelMid;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(SHOOTER_X, SHOOTER_Y, 32, 0, Math.PI * 2);
    ctx.stroke();

    // Active chambered bubble inside hub (unless flying or clearing with 0 shots)
    if (state.shotsLeft > 0 || state.flying === null) {
      const sprite = this.getSprite(state.currentBubble, state.colorblindIcons);
      const scalePop = 1 + Math.sin(state.swapAnim * Math.PI) * 0.25;
      const drawSize = drawRadiusScale * 2 * 1.03 * scalePop;
      ctx.save();
      ctx.translate(SHOOTER_X, SHOOTER_Y);
      if (state.currentBubble === 'rainbow' || state.currentBubble === 'fireball') {
        ctx.rotate(state.time * 2.5);
      }
      ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      ctx.restore();
    }

    // Side Next Bubble Pedestal (right-side on canvas? No, left-side so easy for thumbs & HUD!)
    const nextX = SHOOTER_X - 84;
    const nextY = SHOOTER_Y + 20;
    ctx.fillStyle = 'rgba(13, 21, 59, 0.72)';
    ctx.strokeStyle = 'rgba(165, 198, 255, 0.36)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(nextX, nextY, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const nextSprite = this.getSprite(state.nextBubble, state.colorblindIcons);
    const nextSize = BUBBLE_RADIUS * 1.56;
    ctx.drawImage(nextSprite, nextX - nextSize / 2, nextY - nextSize / 2, nextSize, nextSize);

    // Subtle swap hint caption under next bubble
    ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
    ctx.font = '700 10px ui-rounded, "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NEXT', nextX, nextY + 34);

    // Remaining Shots badge counter on right side of cannon
    const shotX = SHOOTER_X + 84;
    const shotY = SHOOTER_Y + 20;
    const lowShots = state.shotsLeft <= 5;
    ctx.fillStyle = lowShots ? 'rgba(190, 18, 60, 0.85)' : 'rgba(13, 21, 59, 0.78)';
    ctx.strokeStyle = lowShots ? '#fda4af' : 'rgba(165, 198, 255, 0.42)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(shotX, shotY, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 17px ui-rounded, "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.max(0, state.shotsLeft)), shotX, shotY + 1);

    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = lowShots ? '#fda4af' : 'rgba(226, 232, 240, 0.78)';
    ctx.font = '700 10px ui-rounded, "Segoe UI", system-ui, sans-serif';
    ctx.fillText('SHOTS', shotX, shotY + 34);

    ctx.restore();
  }
}
