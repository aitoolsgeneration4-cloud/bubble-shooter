import React, { useEffect, useRef } from 'react';
import { ALL_COLORS, BUBBLE_PALETTES } from '../game/constants';

interface FloatingOrb {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  color: string;
  hi: string;
  deep: string;
  phase: number;
  alpha: number;
}

export const AnimatedBubbleBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let orbs: FloatingOrb[] = [];

    const seed = () => {
      const count = Math.min(28, Math.max(14, Math.floor((width * height) / 48000)));
      orbs = Array.from({ length: count }, (_, i) => {
        const pal = BUBBLE_PALETTES[ALL_COLORS[i % ALL_COLORS.length]];
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: 16 + Math.random() * 44,
          vy: -(16 + Math.random() * 28),
          vx: (Math.random() - 0.5) * 14,
          color: pal.mid,
          hi: pal.highlight,
          deep: pal.deep,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.24 + Math.random() * 0.34,
        };
      });
    };

    const resize = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (orbs.length === 0) seed();
    };

    resize();
    window.addEventListener('resize', resize);

    let last = performance.now();
    let elapsed = 0;

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!prefersReduced) elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      for (const orb of orbs) {
        if (!prefersReduced) {
          orb.y += orb.vy * dt;
          orb.x += (orb.vx + Math.sin(elapsed * 0.8 + orb.phase) * 10) * dt;
          if (orb.y < -orb.r * 1.4) {
            orb.y = height + orb.r * 1.3;
            orb.x = Math.random() * width;
          }
          if (orb.x < -orb.r * 1.4) orb.x = width + orb.r;
          if (orb.x > width + orb.r * 1.4) orb.x = -orb.r;
        }

        ctx.save();
        ctx.globalAlpha = orb.alpha;
        const g = ctx.createRadialGradient(
          orb.x - orb.r * 0.32,
          orb.y - orb.r * 0.36,
          orb.r * 0.08,
          orb.x,
          orb.y,
          orb.r
        );
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.22, orb.hi);
        g.addColorStop(0.62, orb.color);
        g.addColorStop(1, orb.deep);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
        ctx.fill();

        // Glossy specular crescent
        ctx.save();
        ctx.translate(orb.x - orb.r * 0.34, orb.y - orb.r * 0.36);
        ctx.rotate(-0.62);
        ctx.fillStyle = 'rgba(255,255,255,0.68)';
        ctx.beginPath();
        ctx.ellipse(0, 0, orb.r * 0.28, orb.r * 0.13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.r - 1, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
      }

      if (!prefersReduced) rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
};
