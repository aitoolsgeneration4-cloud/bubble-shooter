import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Coins,
  Grid2x2,
  Home,
  Layers,
  Music,
  Pause,
  Play,
  RotateCcw,
  Settings,
  ShoppingBag,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { soundManager } from '../game/audio';
import { BOOSTER_COSTS, getStageById, TOTAL_LEVELS } from '../game/constants';
import { BubbleGameEngine } from '../game/engine';
import type {
  GameHudSnapshot,
  GameSettings,
  SaveData,
  SpecialBubble,
} from '../game/types';
import { BubbleBadge } from './BubbleBadge';

interface Props {
  levelId: number;
  save: SaveData;
  onLevelComplete: (payload: {
    level: number;
    score: number;
    stars: number;
    coinsEarned: number;
    bonusScore: number;
    pops: number;
  }) => void;
  onConsumeBooster: (booster: SpecialBubble) => void;
  onBuyExtraShots: () => boolean;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onOpenShop: () => void;
  onOpenStages: () => void;
  onOpenPowersSettings: () => void;
  onOpenSettings: () => void;
  onGoLevels: () => void;
  onGoHome: () => void;
  onNextLevel: () => void;
  onPauseChange: (paused: boolean) => void;
  externalPaused: boolean;
  pendingPowerArm: { kind: SpecialBubble; nonce: number } | null;
}

export const GameScreen: React.FC<Props> = ({
  levelId,
  save,
  onLevelComplete,
  onConsumeBooster,
  onBuyExtraShots,
  onUpdateSettings,
  onOpenShop,
  onOpenStages,
  onOpenPowersSettings,
  onOpenSettings,
  onGoLevels,
  onGoHome,
  onNextLevel,
  onPauseChange,
  externalPaused,
  pendingPowerArm,
}) => {
  const activeStage = getStageById(save.activeStage);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BubbleGameEngine | null>(null);
  const [hud, setHud] = useState<GameHudSnapshot | null>(null);
  const [showPauseModal, setShowPauseModal] = useState(false);

  // Store latest callbacks in refs so engine doesn't restart unnecessarily
  const cbRef = useRef({ onLevelComplete, onConsumeBooster });
  cbRef.current = { onLevelComplete, onConsumeBooster };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new BubbleGameEngine(canvas, levelId, save.highScore, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onLevelComplete: (payload) => cbRef.current.onLevelComplete(payload),
      onGameOver: () => {},
      onConsumeBooster: (b) => cbRef.current.onConsumeBooster(b),
    });

    engine.configure({
      skinId: save.activeSkin,
      stageId: save.activeStage,
      aimAssist: save.settings.aimAssist,
      colorblindIcons: save.settings.colorblindIcons,
      hapticsEnabled: save.settings.hapticsEnabled,
      highScore: save.highScore,
    });

    engineRef.current = engine;
    setShowPauseModal(false);

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // Intentionally recreate engine only when levelId changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelId]);

  // Keep engine settings, stage theme & skin synced live without resetting level
  useEffect(() => {
    engineRef.current?.configure({
      skinId: save.activeSkin,
      stageId: save.activeStage,
      aimAssist: save.settings.aimAssist,
      colorblindIcons: save.settings.colorblindIcons,
      hapticsEnabled: save.settings.hapticsEnabled,
      highScore: save.highScore,
    });
  }, [save.activeSkin, save.activeStage, save.settings, save.highScore]);

  // Arm a power selected directly from Settings -> Powers
  useEffect(() => {
    if (!pendingPowerArm) return;
    if (save.boosters[pendingPowerArm.kind] > 0) {
      engineRef.current?.armBooster(pendingPowerArm.kind);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPowerArm?.nonce]);

  // Pause engine automatically when Shop modal opens over game
  useEffect(() => {
    const paused = showPauseModal || externalPaused;
    engineRef.current?.setPaused(paused);
    onPauseChange(paused);
  }, [showPauseModal, externalPaused, onPauseChange]);

  // Escape key toggles Pause
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !externalPaused) {
        if (hud?.status === 'playing' || hud?.status === 'paused') {
          setShowPauseModal((v) => !v);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [externalPaused, hud?.status]);

  const handleBoosterClick = (kind: SpecialBubble) => {
    soundManager.unlock();
    const owned = save.boosters[kind];
    if (owned <= 0) {
      onOpenShop();
      return;
    }
    engineRef.current?.armBooster(kind);
  };

  const handleRestart = () => {
    setShowPauseModal(false);
    engineRef.current?.restartLevel();
  };

  const handleContinueShots = () => {
    if (onBuyExtraShots()) {
      engineRef.current?.continueWithExtraShots(5);
    }
  };

  const progressPct = hud
    ? Math.min(100, (hud.score / Math.max(1, hud.starThresholds[2])) * 100)
    : 0;
  const star1Pos = hud ? (hud.starThresholds[0] / hud.starThresholds[2]) * 100 : 50;
  const star2Pos = hud ? (hud.starThresholds[1] / hud.starThresholds[2]) * 100 : 75;

  return (
    <div className="relative z-10 flex h-full w-full flex-col overflow-hidden">
      {/* Compact Responsive Top HUD */}
      <header className="flex w-full shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#0b143b]/80 px-2.5 py-2 backdrop-blur-md sm:gap-4 sm:px-5">
        {/* Left: Pause & Restart */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setShowPauseModal(true);
            }}
            aria-label="Pause game"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
          >
            <Pause className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={handleRestart}
            aria-label="Restart level"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
          >
            <RotateCcw className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Center: Level, Score / Target, Star Progress */}
        <div className="flex min-w-0 flex-1 flex-col items-center max-w-md px-1">
          <div className="flex w-full items-baseline justify-between gap-2 text-xs sm:text-sm">
            <span className="font-display font-black text-sky-200 whitespace-nowrap shrink-0 tabular-nums">
              Level {hud?.level ?? levelId}
              <span className="hidden text-indigo-300/80 font-semibold sm:inline">
                {' '}
                · {hud?.difficulty ?? ''}
              </span>
            </span>

            <span className="font-display font-black text-white tabular-nums truncate">
              {(hud?.score ?? 0).toLocaleString()}
              <span className="text-xs font-semibold text-indigo-200/75">
                {' '}
                / {(hud?.targetScore ?? 0).toLocaleString()}
              </span>
            </span>

            <span
              className={`font-display text-xs font-black tabular-nums whitespace-nowrap shrink-0 ${
                (hud?.shotsLeft ?? 99) <= 5 ? 'text-rose-300' : 'text-amber-200'
              }`}
            >
              {hud?.shotsLeft ?? 0} shots
            </span>
          </div>

          {/* Smooth Score & Star Threshold Bar */}
          <div className="relative mt-1 h-2.5 w-full rounded-full bg-slate-950/75 ring-1 ring-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 via-indigo-400 to-amber-300 transition-[width] duration-200"
              style={{ width: `${progressPct}%` }}
            />
            {[star1Pos, star2Pos, 98].map((pos, idx) => {
              const reached =
                hud && hud.score >= hud.starThresholds[idx];
              return (
                <Star
                  key={idx}
                  style={{ left: `${pos}%` }}
                  className={`absolute -top-1 h-4 w-4 -translate-x-1/2 transition-transform ${
                    reached
                      ? 'scale-110 fill-yellow-300 text-yellow-200 drop-shadow-[0_0_6px_rgba(253,224,71,0.75)]'
                      : 'fill-slate-800 text-slate-500'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Right: Stage Theme Switcher, Coins & Sound toggle */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenStages}
            title={`Stage ${activeStage.stageNumber}: ${activeStage.name} (Click to change)`}
            aria-label="Change stage"
            className="flex h-10 items-center gap-1.5 rounded-xl border border-emerald-300/30 bg-emerald-500/15 px-2.5 text-xs font-bold text-emerald-100 transition hover:bg-emerald-500/25 active:scale-95"
          >
            <Layers className="h-4 w-4 text-emerald-300 shrink-0" />
            <span className="hidden md:inline whitespace-nowrap">
              {activeStage.name}
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenShop}
            className="hidden h-10 items-center gap-1.5 rounded-xl border border-amber-300/25 bg-amber-500/15 px-2.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 sm:flex tabular-nums"
          >
            <Coins className="h-4 w-4 text-amber-300" />
            {save.coins.toLocaleString()}
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ soundEnabled: !save.settings.soundEnabled })
            }
            aria-label="Toggle sound"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
          >
            {save.settings.soundEnabled ? (
              <Volume2 className="h-4.5 w-4.5 text-sky-200" />
            ) : (
              <VolumeX className="h-4.5 w-4.5 text-rose-300" />
            )}
          </button>
        </div>
      </header>

      {/* Main Arena Canvas Container (full flexible height, portrait & landscape safe) */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-1 py-1 sm:px-4 sm:py-2">
        <canvas
          ref={canvasRef}
          className="h-full w-full touch-none select-none cursor-crosshair"
        />

        {/* Desktop side hint card on wide screens only */}
        <div className="pointer-events-none hidden xl:flex absolute left-6 top-6 w-52 flex-col gap-2 rounded-2xl border border-white/10 bg-[#0d153e]/65 p-4 text-xs text-indigo-100/85 backdrop-blur-sm">
          <div className="font-display text-sm font-black text-white">
            {hud?.patternName ?? `Level ${levelId}`}
          </div>
          <div className="tabular-nums text-indigo-200/80">
            Bubbles Left: <strong className="text-white">{hud?.bubblesLeft ?? 0}</strong>
          </div>
          <div className="tabular-nums text-indigo-200/80">
            Best Score: <strong className="text-amber-200">{(save.levelBestScores[levelId] || 0).toLocaleString()}</strong>
          </div>
          <div className="mt-1 border-t border-white/10 pt-2 text-[11px] leading-relaxed text-indigo-200/75">
            Move mouse or drag to aim · Click / Space to shoot · Right-click or S to swap
          </div>
        </div>
      </div>

      {/* Bottom Interactive Power-Up & Swap Dock */}
      <footer className="flex w-full shrink-0 items-center justify-center gap-2 border-t border-white/10 bg-[#0b143b]/85 px-2.5 py-2 backdrop-blur-md sm:gap-3 sm:py-2.5">
        <button
          type="button"
          onClick={() => engineRef.current?.swapBubbles()}
          title="Swap current and next bubble"
          className="flex min-h-[48px] items-center gap-2 rounded-2xl border border-sky-300/30 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-sky-500/25 active:scale-95 whitespace-nowrap"
        >
          {hud && <BubbleBadge kind={hud.nextBubble} size={28} />}
          <span className="hidden sm:inline">Swap</span>
          <ArrowLeftRight className="h-4 w-4 text-sky-200" />
        </button>

        {(['bomb', 'rainbow', 'fireball'] as SpecialBubble[]).map((kind) => {
          const count = save.boosters[kind];
          const armed = hud?.armedBooster === kind;
          const label =
            kind === 'bomb'
              ? 'Bomb'
              : kind === 'rainbow'
                ? 'Rainbow'
                : 'Fireball';

          return (
            <button
              key={kind}
              type="button"
              onClick={() => handleBoosterClick(kind)}
              className={`relative flex min-h-[48px] items-center gap-1.5 rounded-2xl border px-3 py-1.5 text-xs font-bold transition active:scale-95 whitespace-nowrap ${
                armed
                  ? 'border-amber-300 bg-amber-500/30 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                  : count > 0
                    ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                    : 'border-white/10 bg-white/5 text-indigo-200/70 hover:bg-white/10'
              }`}
            >
              <BubbleBadge kind={kind} size={28} />
              <span className="hidden xs:inline sm:inline">{label}</span>
              <span
                className={`ml-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[11px] font-black tabular-nums ${
                  count > 0
                    ? armed
                      ? 'bg-amber-300 text-slate-950'
                      : 'bg-indigo-500 text-white'
                    : 'bg-slate-700 text-amber-300'
                }`}
              >
                {count > 0 ? count : '+'}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenShop}
          aria-label="Open shop"
          className="flex min-h-[48px] items-center gap-1.5 rounded-2xl border border-fuchsia-300/30 bg-fuchsia-500/15 px-3 py-1.5 text-xs font-bold text-fuchsia-100 transition hover:bg-fuchsia-500/25 active:scale-95 sm:hidden"
        >
          <Coins className="h-4 w-4 text-amber-300" />
          <span className="tabular-nums">{save.coins}</span>
        </button>
      </footer>

      {/* Pause Modal */}
      {showPauseModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
          <div className="animate-modal-pop w-full max-w-xs rounded-3xl border border-indigo-300/30 bg-gradient-to-b from-[#172159] to-[#0f163b] p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-black text-white">
              PAUSED
            </h2>
            <p className="mt-1 text-xs font-semibold text-indigo-200/80">
              Level {levelId} · {hud?.patternName}
            </p>

            <div className="mt-4 flex justify-center gap-3">
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ soundEnabled: !save.settings.soundEnabled })
                }
                className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  save.settings.soundEnabled
                    ? 'border-sky-300/40 bg-sky-500/25 text-white'
                    : 'border-white/10 bg-white/5 text-slate-400'
                }`}
              >
                {save.settings.soundEnabled ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
                SFX {save.settings.soundEnabled ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ musicEnabled: !save.settings.musicEnabled })
                }
                className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  save.settings.musicEnabled
                    ? 'border-indigo-300/40 bg-indigo-500/25 text-white'
                    : 'border-white/10 bg-white/5 text-slate-400'
                }`}
              >
                <Music className="h-4 w-4" />
                Music {save.settings.musicEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setShowPauseModal(false);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-teal-600 py-3 font-display text-base font-black text-white hover:brightness-105 active:translate-y-0.5"
              >
                <Play className="h-5 w-5 fill-white" />
                Resume
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/10 py-2.5 text-sm font-bold text-white hover:bg-white/20"
              >
                <RotateCcw className="h-4 w-4" />
                Restart Level
              </button>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowPauseModal(false);
                    onOpenStages();
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300/25 bg-emerald-500/15 py-2.5 text-xs font-bold text-emerald-100 hover:bg-emerald-500/25"
                >
                  <Layers className="h-4 w-4" />
                  Stages
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowPauseModal(false);
                    onOpenPowersSettings();
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-300/25 bg-amber-500/15 py-2.5 text-xs font-bold text-amber-100 hover:bg-amber-500/25"
                >
                  <Zap className="h-4 w-4" />
                  Powers
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowPauseModal(false);
                  onOpenSettings();
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-bold text-indigo-100 hover:bg-white/15"
              >
                <Settings className="h-4 w-4" />
                Settings
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onGoLevels}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-bold text-indigo-100 hover:bg-white/15"
                >
                  <Grid2x2 className="h-4 w-4" />
                  Levels
                </button>
                <button
                  type="button"
                  onClick={onGoHome}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-bold text-indigo-100 hover:bg-white/15"
                >
                  <Home className="h-4 w-4" />
                  Home
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Win Modal: LEVEL COMPLETED */}
      {hud?.status === 'won' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
          <div className="animate-modal-pop w-full max-w-sm rounded-3xl border border-amber-300/45 bg-gradient-to-b from-[#1d286b] to-[#111740] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
            <h2 className="font-display text-3xl font-black tracking-tight text-amber-300 drop-shadow">
              LEVEL COMPLETED
            </h2>
            <p className="mt-1 text-xs font-bold text-indigo-200/85">
              Level {hud.level} · {hud.patternName}
            </p>

            {/* Animated earned stars */}
            <div className="my-5 flex items-center justify-center gap-3">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  style={{ animationDelay: `${s * 120}ms` }}
                  className={`${
                    s === 2 ? 'h-14 w-14 -mt-3' : 'h-11 w-11'
                  } animate-star-burst ${
                    s <= hud.earnedStars
                      ? 'fill-yellow-300 text-amber-400 drop-shadow-[0_0_16px_rgba(253,224,71,0.75)]'
                      : 'fill-slate-800/80 text-slate-600'
                  }`}
                />
              ))}
            </div>

            {hud.isNewHighScore && (
              <div className="mb-3 inline-flex items-center gap-1.5 text-xs font-black text-amber-200">
                <Trophy className="h-4 w-4 text-yellow-300" />
                New High Score!
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-slate-950/40 p-3.5 text-center">
              <div>
                <div className="text-[11px] font-semibold text-indigo-200/75">
                  Score
                </div>
                <div className="font-display text-xl font-black text-white tabular-nums">
                  {hud.score.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-indigo-200/75">
                  Coins Earned
                </div>
                <div className="flex items-center justify-center gap-1 font-display text-xl font-black text-amber-300 tabular-nums">
                  <Coins className="h-4.5 w-4.5" />+{hud.coinsEarned}
                </div>
              </div>
            </div>

            {hud.bonusScore > 0 && (
              <p className="mt-2.5 text-xs font-bold text-emerald-300 tabular-nums">
                Includes +{hud.bonusScore.toLocaleString()} extra shots bonus
              </p>
            )}

            <div className="mt-5 space-y-2.5">
              {hud.level < TOTAL_LEVELS ? (
                <button
                  type="button"
                  onClick={onNextLevel}
                  className="btn-shine flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-400 to-teal-600 py-3.5 font-display text-lg font-black text-white shadow-lg hover:brightness-105 active:translate-y-0.5"
                >
                  <Play className="h-5 w-5 fill-white" />
                  Next Level
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onGoLevels}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 py-3.5 font-display text-lg font-black text-slate-950"
                >
                  All 120 Levels Complete!
                </button>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 py-2.5 text-sm font-bold text-white hover:bg-white/20"
                >
                  <RotateCcw className="h-4 w-4" />
                  Replay
                </button>
                <button
                  type="button"
                  onClick={onGoHome}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 py-2.5 text-sm font-bold text-white hover:bg-white/20"
                >
                  <Home className="h-4 w-4" />
                  Home
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lose Modal: GAME OVER */}
      {hud?.status === 'lost' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
          <div className="animate-modal-pop w-full max-w-sm rounded-3xl border border-rose-400/40 bg-gradient-to-b from-[#2b1542] to-[#121030] p-6 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-black tracking-tight text-rose-300">
              GAME OVER
            </h2>
            <p className="mt-1.5 text-xs font-semibold text-indigo-100/80">
              {hud.loseReason === 'danger'
                ? 'Bubbles crossed the warning line.'
                : 'Out of shots before clearing the board.'}
            </p>

            <div className="my-5 grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-slate-950/45 p-3.5">
              <div>
                <div className="text-[11px] font-semibold text-indigo-200/70">
                  Score
                </div>
                <div className="font-display text-xl font-black text-white tabular-nums">
                  {hud.score.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-indigo-200/70">
                  Left
                </div>
                <div className="font-display text-xl font-black text-rose-200 tabular-nums">
                  {hud.bubblesLeft}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {save.coins >= BOOSTER_COSTS.continueShots ? (
                <button
                  type="button"
                  onClick={handleContinueShots}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 py-3 font-display text-base font-black text-slate-950 hover:brightness-105 active:translate-y-0.5"
                >
                  +5 Shots
                  <span className="flex items-center gap-1 text-sm font-black">
                    <Coins className="h-4 w-4" />
                    {BOOSTER_COSTS.continueShots}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenShop}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-fuchsia-300/30 bg-fuchsia-500/20 py-2.5 text-xs font-bold text-fuchsia-100 hover:bg-fuchsia-500/30"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Visit Shop
                </button>
              )}

              <button
                type="button"
                onClick={handleRestart}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-sky-800 bg-gradient-to-b from-sky-400 to-indigo-600 py-3 font-display text-base font-black text-white hover:brightness-105 active:translate-y-0.5"
              >
                <RotateCcw className="h-5 w-5" />
                Retry
              </button>

              <button
                type="button"
                onClick={onGoHome}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 py-2.5 text-sm font-bold text-white hover:bg-white/20"
              >
                <Home className="h-4 w-4" />
                Home
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
