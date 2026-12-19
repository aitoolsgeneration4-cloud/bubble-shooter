import React from 'react';
import { BUBBLE_PALETTES } from '../game/constants';
import type { BubbleKind } from '../game/types';

interface Props {
  kind: BubbleKind;
  size?: number;
  className?: string;
}

export const BubbleBadge: React.FC<Props> = ({ kind, size = 34, className = '' }) => {
  const id = `bb_${kind}_${size}`;

  if (kind === 'bomb') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={className}>
        <defs>
          <radialGradient id={`${id}_g`} cx="35%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#64748b" />
            <stop offset="40%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
        </defs>
        <rect x="24" y="3" width="16" height="9" rx="3" fill="#fbbf24" />
        <circle cx="32" cy="34" r="24" fill={`url(#${id}_g)`} stroke="#ff6b2b" strokeWidth="3.2" />
        <path
          d="M32 21 L35 30 L45 34 L35 38 L32 47 L29 38 L19 34 L29 30 Z"
          fill="#fef08a"
        />
        <ellipse cx="22" cy="22" rx="7" ry="3.5" transform="rotate(-32 22 22)" fill="#fff" opacity="0.5" />
      </svg>
    );
  }

  if (kind === 'rainbow') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={className}>
        <defs>
          <clipPath id={`${id}_c`}>
            <circle cx="32" cy="32" r="25" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${id}_c)`}>
          <path d="M32 32 L58 32 A26 26 0 0 1 45 55 Z" fill="#ff3468" />
          <path d="M32 32 L45 55 A26 26 0 0 1 19 55 Z" fill="#ff7426" />
          <path d="M32 32 L19 55 A26 26 0 0 1 6 32 Z" fill="#ffc619" />
          <path d="M32 32 L6 32 A26 26 0 0 1 19 9 Z" fill="#19d678" />
          <path d="M32 32 L19 9 A26 26 0 0 1 45 9 Z" fill="#239aff" />
          <path d="M32 32 L45 9 A26 26 0 0 1 58 32 Z" fill="#b147ff" />
        </g>
        <circle cx="32" cy="32" r="25" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="2.4" />
        <path
          d="M32 19 L35 29 L45 32 L35 35 L32 45 L29 35 L19 32 L29 29 Z"
          fill="#ffffff"
        />
        <ellipse cx="22" cy="20" rx="7" ry="3.5" transform="rotate(-32 22 20)" fill="#fff" opacity="0.72" />
      </svg>
    );
  }

  if (kind === 'fireball') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={className}>
        <defs>
          <radialGradient id={`${id}_f`} cx="36%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#fffef0" />
            <stop offset="32%" stopColor="#fde047" />
            <stop offset="72%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#b91c1c" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="25" fill={`url(#${id}_f)`} stroke="#fef08a" strokeWidth="2.4" />
        <path
          d="M32 14 C44 26 44 46 32 49 C20 46 20 26 32 14 Z"
          fill="#fffbe6"
          opacity="0.9"
        />
        <ellipse cx="22" cy="20" rx="6" ry="3" transform="rotate(-32 22 20)" fill="#fff" opacity="0.65" />
      </svg>
    );
  }

  const p = BUBBLE_PALETTES[kind];
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className}>
      <defs>
        <radialGradient id={`${id}_n`} cx="35%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="20%" stopColor={p.highlight} />
          <stop offset="60%" stopColor={p.mid} />
          <stop offset="100%" stopColor={p.deep} />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="25" fill={`url(#${id}_n)`} stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
      <ellipse cx="22" cy="20" rx="8" ry="4" transform="rotate(-32 22 20)" fill="#fff" opacity="0.82" />
    </svg>
  );
};
