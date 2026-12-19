import React, { useState } from 'react';
import {
  Check,
  Coins,
  Crosshair,
  Eye,
  Layers,
  Music,
  Play,
  RotateCcw,
  Settings,
  Smartphone,
  Volume2,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { BOOSTER_COSTS, STAGES } from '../game/constants';
import type {
  GameSettings,
  SaveData,
  SpecialBubble,
  StageId,
} from '../game/types';
import { BubbleBadge } from './BubbleBadge';
import { PWAInstallButton } from './PWAInstallButton';

interface Props {
  save: SaveData;
  initialTab?: 'general' | 'stages' | 'powers';
  inGame: boolean;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onSelectStage: (stageId: StageId) => void;
  onJumpToStageLevel: (stageId: StageId) => void;
  onBuyBooster: (kind: SpecialBubble, cost: number, qty?: number) => boolean;
  onUsePowerInGame?: (kind: SpecialBubble) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<Props> = ({
  save,
  initialTab = 'general',
  inGame,
  onUpdate,
  onSelectStage,
  onJumpToStageLevel,
  onBuyBooster,
  onUsePowerInGame,
  onResetProgress,
  onClose,
}) => {
  const [tab, setTab] = useState<'general' | 'stages' | 'powers'>(initialTab);
  const [confirmReset, setConfirmReset] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1500);
  };

  const toggles: Array<{
    key: keyof GameSettings;
    label: string;
    desc: string;
    icon: React.ReactNode;
  }> = [
    {
      key: 'soundEnabled',
      label: 'Sound Effects',
      desc: 'Pop, bounce, cannon, and combo audio',
      icon: <Volume2 className="h-4.5 w-4.5 text-sky-300" />,
    },
    {
      key: 'musicEnabled',
      label: 'Background Music',
      desc: 'Gentle synthesized loop while playing',
      icon: <Music className="h-4.5 w-4.5 text-indigo-300" />,
    },
    {
      key: 'aimAssist',
      label: 'Dotted Aiming Guide',
      desc: 'Shows bounce trajectory and target preview',
      icon: <Crosshair className="h-4.5 w-4.5 text-emerald-300" />,
    },
    {
      key: 'colorblindIcons',
      label: 'Bubble Symbols',
      desc: 'Subtle carved icon inside each color',
      icon: <Eye className="h-4.5 w-4.5 text-amber-300" />,
    },
    {
      key: 'hapticsEnabled',
      label: 'Touch Vibration',
      desc: 'Short haptics on supported mobile devices',
      icon: <Smartphone className="h-4.5 w-4.5 text-fuchsia-300" />,
    },
  ];

  const powers: Array<{
    kind: SpecialBubble;
    title: string;
    desc: string;
    cost: number;
    owned: number;
  }> = [
    {
      kind: 'bomb',
      title: 'Bomb Bubble',
      desc: 'Explodes in a big blast radius clearing nearby bubbles.',
      cost: BOOSTER_COSTS.bomb,
      owned: save.boosters.bomb,
    },
    {
      kind: 'rainbow',
      title: 'Rainbow Bubble',
      desc: 'Matches any bubble color to pop large clusters.',
      cost: BOOSTER_COSTS.rainbow,
      owned: save.boosters.rainbow,
    },
    {
      kind: 'fireball',
      title: 'Fireball Power',
      desc: 'Slices straight through every bubble up to the top.',
      cost: BOOSTER_COSTS.fireball,
      owned: save.boosters.fireball,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="animate-modal-pop flex max-h-[88vh] w-full max-w-md flex-col rounded-3xl border border-indigo-300/30 bg-gradient-to-b from-[#172159] to-[#0f163b] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 p-4 sm:p-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-200">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-black text-white leading-none">
                Settings
              </h2>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-amber-300 tabular-nums">
                <Coins className="h-3.5 w-3.5" />
                {save.coins.toLocaleString()} Coins
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-indigo-200 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 3-Tab Switcher: General | Stages | Powers */}
        <div className="px-4 pt-3.5 sm:px-5">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-950/50 p-1">
            <button
              type="button"
              onClick={() => setTab('general')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition whitespace-nowrap sm:text-sm ${
                tab === 'general'
                  ? 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white shadow-sm'
                  : 'text-indigo-200/80 hover:text-white'
              }`}
            >
              <Settings className="h-3.5 w-3.5" />
              General
            </button>
            <button
              type="button"
              onClick={() => setTab('stages')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition whitespace-nowrap sm:text-sm ${
                tab === 'stages'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm'
                  : 'text-indigo-200/80 hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Stages
            </button>
            <button
              type="button"
              onClick={() => setTab('powers')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition whitespace-nowrap sm:text-sm ${
                tab === 'powers'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-sm'
                  : 'text-indigo-200/80 hover:text-white'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              Powers
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <div className="nice-scroll flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === 'general' && (
            <div className="space-y-2.5">
              {toggles.map((t) => {
                const on = save.settings[t.key];
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => onUpdate({ [t.key]: !on })}
                    className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 text-left transition hover:bg-white/10"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
                      {t.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-white">{t.label}</div>
                      <div className="text-xs text-indigo-200/75">{t.desc}</div>
                    </div>
                    <div
                      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                        on ? 'bg-emerald-500' : 'bg-slate-600'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                          on ? 'translate-x-5.5' : 'translate-x-0.5'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}

              {/* Offline Ready Info + App Icon preview */}
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-3.5">
                <img
                  src="/pwa-192x192.png"
                  alt="Bubble Shooter icon"
                  className="h-11 w-11 rounded-xl border border-white/20 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-200">
                    <WifiOff className="h-3.5 w-3.5" />
                    Offline Ready Game
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-emerald-100/80">
                    All 120 levels, stages, sounds, and progress work on mobile with zero internet after first load.
                  </p>
                </div>
              </div>

              <div className="pt-1">
                <PWAInstallButton alwaysShowGuideFallback />
              </div>

              <div className="mt-2 border-t border-white/10 pt-3.5">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 py-2.5 text-sm font-bold text-rose-200 transition hover:bg-rose-500/20"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Reset Saved Progress
                  </button>
                ) : (
                  <div className="rounded-2xl border border-rose-400/35 bg-rose-950/50 p-3.5 text-center">
                    <p className="text-xs font-semibold text-rose-100">
                      Reset all levels, stars, coins, stages, and skins on this device?
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="flex-1 rounded-xl bg-white/10 py-2 text-xs font-bold text-white hover:bg-white/20"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onResetProgress();
                          setConfirmReset(false);
                          onClose();
                        }}
                        className="flex-1 rounded-xl bg-rose-600 py-2 text-xs font-bold text-white hover:bg-rose-500"
                      >
                        Confirm Reset
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'stages' && (
            <div className="space-y-3">
              <p className="text-xs font-medium text-indigo-200/80">
                Change the visual Stage theme anytime — even mid-game — or jump straight to that stage’s levels.
              </p>

              {STAGES.map((stage) => {
                const isActive = save.activeStage === stage.id;
                return (
                  <div
                    key={stage.id}
                    className={`relative overflow-hidden rounded-2xl border p-3.5 transition ${
                      isActive
                        ? 'border-amber-300/80 shadow-[0_0_20px_rgba(251,191,36,0.22)]'
                        : 'border-white/15 hover:border-white/30'
                    }`}
                    style={{ background: stage.pageBg }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-sm font-black text-white">
                            Stage {stage.stageNumber}: {stage.name}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-white/80">
                          {stage.tagline} · Lv {stage.levelRange[0]}–{stage.levelRange[1]}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectStage(stage.id);
                            flash(`Stage changed to ${stage.name}`);
                          }}
                          className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-black transition whitespace-nowrap ${
                            isActive
                              ? 'bg-emerald-400 text-slate-950'
                              : 'bg-white/20 text-white hover:bg-white/30 active:scale-95'
                          }`}
                        >
                          {isActive ? (
                            <>
                              <Check className="h-3.5 w-3.5 stroke-[3]" /> Active
                            </>
                          ) : (
                            'Use'
                          )}
                        </button>
                        <button
                          type="button"
                          title={`Play Stage ${stage.stageNumber}`}
                          onClick={() => {
                            onJumpToStageLevel(stage.id);
                            onClose();
                          }}
                          className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-950/55 text-white hover:bg-slate-950/75 active:scale-95"
                        >
                          <Play className="h-3.5 w-3.5 fill-white" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'powers' && (
            <div className="space-y-3">
              <p className="text-xs font-medium text-indigo-200/80">
                Equip powers during gameplay or stock up with earned coins.
              </p>

              {powers.map((item) => {
                const canBuy = save.coins >= item.cost;
                return (
                  <div
                    key={item.kind}
                    className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-3.5"
                  >
                    <BubbleBadge kind={item.kind} size={46} className="shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <h3 className="font-display text-sm font-extrabold text-white">
                          {item.title}
                        </h3>
                        <span className="text-xs font-semibold text-indigo-200/80 tabular-nums">
                          Owned {item.owned}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-indigo-100/75">
                        {item.desc}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        {inGame && item.owned > 0 && onUsePowerInGame && (
                          <button
                            type="button"
                            onClick={() => {
                              onUsePowerInGame(item.kind);
                              onClose();
                            }}
                            className="rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 px-3 py-1.5 text-xs font-black text-slate-950 hover:brightness-105 active:scale-95"
                          >
                            Use Now
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() => {
                            if (onBuyBooster(item.kind, item.cost, 1)) {
                              flash(`Added +1 ${item.title}`);
                            }
                          }}
                          className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-black tabular-nums transition ${
                            canBuy
                              ? 'bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950 hover:brightness-105 active:scale-95'
                              : 'cursor-not-allowed bg-white/10 text-slate-400'
                          }`}
                        >
                          <Coins className="h-3.5 w-3.5" />
                          Buy {item.cost}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Aiming precision bonus toggle right in Powers tab too */}
              <button
                type="button"
                onClick={() => onUpdate({ aimAssist: !save.settings.aimAssist })}
                className="flex w-full items-center gap-3 rounded-2xl border border-sky-300/25 bg-sky-500/10 p-3.5 text-left transition hover:bg-sky-500/15"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/25 text-sky-200">
                  <Crosshair className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-white">Precision Aim Laser</div>
                  <div className="text-xs text-sky-100/75">
                    Shows wall-bounce path & target snap ring
                  </div>
                </div>
                <span className="text-xs font-black text-sky-200">
                  {save.settings.aimAssist ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>
          )}

          {toast && (
            <p className="mt-3 text-center text-xs font-bold text-emerald-300">
              {toast}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
