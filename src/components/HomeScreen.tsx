import React from 'react';
import {
  Coins,
  Gift,
  Grid2x2,
  Layers,
  Music,
  Play,
  Settings,
  ShoppingBag,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getStageById, TOTAL_LEVELS } from '../game/constants';
import { getTotalStars } from '../game/storage';
import type { SaveData } from '../game/types';
import { BubbleBadge } from './BubbleBadge';
import { OfflineDownloadButton } from './OfflineDownloadButton';
import { PWAInstallButton } from './PWAInstallButton';

interface Props {
  save: SaveData;
  dailyAvailable: boolean;
  onPlay: () => void;
  onOpenLevels: () => void;
  onOpenStages: () => void;
  onOpenShop: () => void;
  onOpenDaily: () => void;
  onOpenSettings: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
}

export const HomeScreen: React.FC<Props> = ({
  save,
  dailyAvailable,
  onPlay,
  onOpenLevels,
  onOpenStages,
  onOpenShop,
  onOpenDaily,
  onOpenSettings,
  onToggleSound,
  onToggleMusic,
}) => {
  const totalStars = getTotalStars(save);
  const maxStars = TOTAL_LEVELS * 3;
  const activeStage = getStageById(save.activeStage);

  return (
    <div className="relative z-10 flex h-full w-full flex-col overflow-y-auto nice-scroll">
      {/* Compact top bar with key totals & quick audio controls */}
      <header className="flex w-full items-center justify-between gap-4 px-4 py-3.5 sm:px-7">
        <div className="flex items-center gap-4 text-sm font-bold text-indigo-100 tabular-nums">
          <span className="flex items-center gap-1.5 text-amber-300">
            <Coins className="h-4 w-4 shrink-0" />
            {save.coins.toLocaleString()}
          </span>
          <span className="text-indigo-400/50" aria-hidden="true">
            ·
          </span>
          <span className="flex items-center gap-1.5 text-yellow-200">
            <Star className="h-4 w-4 shrink-0 fill-yellow-300 text-yellow-300" />
            {totalStars}/{maxStars}
          </span>
          <span className="hidden text-indigo-400/50 sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="hidden items-center gap-1.5 text-sky-200 sm:flex">
            <Trophy className="h-4 w-4 shrink-0 text-sky-300" />
            Best {save.highScore.toLocaleString()}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton compact alwaysShowGuideFallback />
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={save.settings.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20 active:scale-95"
          >
            {save.settings.soundEnabled ? (
              <Volume2 className="h-5 w-5 text-sky-200" />
            ) : (
              <VolumeX className="h-5 w-5 text-rose-300" />
            )}
          </button>
          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={save.settings.musicEnabled ? 'Mute music' : 'Enable music'}
            className={`flex h-10 w-10 items-center justify-center rounded-xl border backdrop-blur-sm transition active:scale-95 ${
              save.settings.musicEnabled
                ? 'border-indigo-300/35 bg-indigo-500/25 text-indigo-100 hover:bg-indigo-500/35'
                : 'border-white/15 bg-white/10 text-slate-400 hover:bg-white/15'
            }`}
          >
            <Music className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Main centered focal hero */}
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-5 pb-8 pt-2 sm:max-w-lg">
        {/* Decorative glossy bubble cluster emblem */}
        <div className="animate-float-slow relative mb-3 flex h-24 w-48 items-center justify-center">
          <BubbleBadge kind="blue" size={54} className="relative -mr-4 -mt-5 drop-shadow-[0_10px_18px_rgba(35,154,255,0.45)]" />
          <BubbleBadge kind="rainbow" size={72} className="relative z-10 drop-shadow-[0_12px_22px_rgba(177,71,255,0.5)]" />
          <BubbleBadge kind="red" size={54} className="relative -ml-4 -mt-5 drop-shadow-[0_10px_18px_rgba(255,52,104,0.45)]" />
          <BubbleBadge kind="yellow" size={38} className="absolute -bottom-1 left-7 drop-shadow-lg" />
          <BubbleBadge kind="green" size={36} className="absolute -bottom-1 right-8 drop-shadow-lg" />
        </div>

        {/* Game Title */}
        <h1 className="font-display text-center text-balance text-[clamp(2.6rem,9vw,4rem)] font-black leading-[0.98] tracking-tight text-white drop-shadow-[0_6px_0_rgba(15,23,66,0.92)]">
          <span className="bg-gradient-to-b from-white via-sky-100 to-sky-300 bg-clip-text text-transparent">
            BUBBLE
          </span>
          <br />
          <span className="bg-gradient-to-b from-amber-200 via-yellow-300 to-orange-400 bg-clip-text text-transparent">
            SHOOTER
          </span>
        </h1>
        <p className="mt-2.5 text-center text-sm font-semibold tracking-wide text-indigo-100/85 sm:text-base">
          Ultimate Pop Adventure · {TOTAL_LEVELS} Levels · Play Offline
        </p>

        {/* Active Stage quick switcher */}
        <button
          type="button"
          onClick={onOpenStages}
          className="mt-3 flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/20 active:scale-95"
        >
          <Layers className="h-3.5 w-3.5 text-amber-300" />
          Stage {activeStage.stageNumber}: {activeStage.name}
          <span className="text-sky-200">· Change</span>
        </button>

        {/* Primary Play Action */}
        <button
          type="button"
          onClick={onPlay}
          className="btn-shine mt-5 flex w-full max-w-[300px] items-center justify-center gap-3 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 via-emerald-500 to-teal-600 px-8 py-4 font-display text-2xl font-black tracking-wide text-white shadow-[0_14px_34px_rgba(16,185,129,0.45)] transition-transform duration-150 hover:scale-[1.02] hover:brightness-105 active:translate-y-0.5 active:scale-[0.98]"
        >
          <Play className="h-7 w-7 fill-white" />
          PLAY
          <span className="text-sm font-extrabold text-emerald-100 tabular-nums">
            Lv.{save.unlockedLevel}
          </span>
        </button>

        {/* Secondary Feature Buttons (2x2 clean grid) */}
        <div className="mt-5 grid w-full max-w-[320px] grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onOpenLevels}
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-sky-300/30 border-b-4 border-b-sky-900 bg-gradient-to-b from-sky-500/35 to-indigo-700/55 px-4 py-3 text-sm font-bold text-white backdrop-blur-sm transition hover:brightness-115 active:translate-y-0.5 whitespace-nowrap"
          >
            <Grid2x2 className="h-4.5 w-4.5 text-sky-200 shrink-0" />
            Levels
          </button>

          <button
            type="button"
            onClick={onOpenDaily}
            className="relative flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-amber-300/35 border-b-4 border-b-amber-900 bg-gradient-to-b from-amber-500/35 to-orange-700/55 px-4 py-3 text-sm font-bold text-white backdrop-blur-sm transition hover:brightness-115 active:translate-y-0.5 whitespace-nowrap"
          >
            <Gift className="h-4.5 w-4.5 text-amber-200 shrink-0" />
            Daily Rewards
            {dailyAvailable && (
              <span
                aria-label="Reward available"
                className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[11px] font-black text-white shadow-md ring-2 ring-[#0b1336]"
              >
                !
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenShop}
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-fuchsia-300/30 border-b-4 border-b-purple-950 bg-gradient-to-b from-purple-500/35 to-fuchsia-800/55 px-4 py-3 text-sm font-bold text-white backdrop-blur-sm transition hover:brightness-115 active:translate-y-0.5 whitespace-nowrap"
          >
            <ShoppingBag className="h-4.5 w-4.5 text-fuchsia-200 shrink-0" />
            Shop
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-indigo-300/25 border-b-4 border-b-slate-900 bg-gradient-to-b from-indigo-500/30 to-slate-800/65 px-4 py-3 text-sm font-bold text-white backdrop-blur-sm transition hover:brightness-115 active:translate-y-0.5 whitespace-nowrap"
          >
            <Settings className="h-4.5 w-4.5 text-indigo-200 shrink-0" />
            Settings
          </button>
        </div>

        {/* Offline Download Game button & live Offline Ready progress */}
        <div className="mt-4 flex w-full justify-center">
          <OfflineDownloadButton compact />
        </div>

        {/* High score mobile summary */}
        <p className="mt-4 text-center text-xs font-medium text-indigo-200/75 sm:hidden tabular-nums">
          High Score: {save.highScore.toLocaleString()} · Bubbles Popped: {save.totalPops.toLocaleString()}
        </p>
      </main>
    </div>
  );
};
