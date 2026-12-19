import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Coins, Lock, Star } from 'lucide-react';
import { STAGES, TOTAL_LEVELS } from '../game/constants';
import { getAllLevelsMeta } from '../game/levels';
import { getTotalStars } from '../game/storage';
import type { Difficulty, SaveData, StageId } from '../game/types';

interface Props {
  save: SaveData;
  onSelectLevel: (levelId: number) => void;
  onSelectStageTheme: (stageId: StageId) => void;
  onBack: () => void;
}

type FilterOption = 'All' | Difficulty;

export const LevelSelectScreen: React.FC<Props> = ({
  save,
  onSelectLevel,
  onSelectStageTheme,
  onBack,
}) => {
  const [filter, setFilter] = useState<FilterOption>('All');
  const [stageFilter, setStageFilter] = useState<'all' | StageId>('all');
  const allLevels = useMemo(() => getAllLevelsMeta(), []);
  const totalStars = getTotalStars(save);

  const visible = useMemo(() => {
    return allLevels.filter((lvl) => {
      if (filter !== 'All' && lvl.difficulty !== filter) return false;
      if (stageFilter !== 'all') {
        const st = STAGES.find((s) => s.id === stageFilter);
        if (st && (lvl.id < st.levelRange[0] || lvl.id > st.levelRange[1])) {
          return false;
        }
      }
      return true;
    });
  }, [allLevels, filter, stageFilter]);

  const difficultyTone = (diff: Difficulty) => {
    if (diff === 'Easy') return 'text-emerald-300';
    if (diff === 'Medium') return 'text-amber-300';
    return 'text-rose-300';
  };

  return (
    <div className="relative z-10 flex h-full w-full flex-col overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between gap-4 border-b border-white/10 bg-[#0d153e]/65 px-4 py-3.5 backdrop-blur-md sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to home"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="font-display text-xl font-black tracking-tight text-white sm:text-2xl">
              Stages & Levels
            </h1>
            <p className="text-xs font-medium text-indigo-200/80 tabular-nums">
              {save.unlockedLevel}/{TOTAL_LEVELS} Unlocked · {totalStars}/{TOTAL_LEVELS * 3} Stars
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-sm font-bold text-amber-300 tabular-nums">
          <Coins className="h-4 w-4" />
          {save.coins.toLocaleString()}
        </div>
      </header>

      {/* Scrollable container holding Stage selector cards + Difficulty tabs + Level Grid */}
      <div className="nice-scroll mx-auto w-full max-w-4xl flex-1 overflow-y-auto px-4 pb-8 pt-4 sm:px-6">
        {/* Horizontal / Grid Stage Theme Picker */}
        <div className="mb-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-sm font-black text-white">
              Choose Stage
            </h2>
            {stageFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setStageFilter('all')}
                className="text-xs font-bold text-sky-300 hover:underline"
              >
                Show All 120
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {STAGES.map((st) => {
              const isSelectedFilter = stageFilter === st.id;
              const isActiveTheme = save.activeStage === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    onSelectStageTheme(st.id);
                    setStageFilter(isSelectedFilter ? 'all' : st.id);
                  }}
                  style={{ background: st.pageBg }}
                  className={`relative flex min-h-[72px] flex-col items-start justify-between rounded-2xl border p-2.5 text-left transition-transform hover:scale-[1.03] active:scale-95 ${
                    isSelectedFilter || isActiveTheme
                      ? 'border-amber-300 shadow-[0_6px_18px_rgba(251,191,36,0.22)]'
                      : 'border-white/20 opacity-90 hover:opacity-100'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className="text-[10px] font-black text-white/85">
                      Stage {st.stageNumber}
                    </span>
                    {isActiveTheme && (
                      <Check className="h-3.5 w-3.5 text-emerald-300 stroke-[3]" />
                    )}
                  </div>
                  <div>
                    <div className="font-display text-xs font-black text-white leading-tight">
                      {st.name}
                    </div>
                    <div className="text-[10px] font-semibold text-white/75 tabular-nums">
                      Lv {st.levelRange[0]}–{st.levelRange[1]}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Difficulty filter segmented control */}
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-xl bg-slate-950/45 p-1">
            {(['All', 'Easy', 'Medium', 'Hard'] as FilterOption[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setFilter(opt)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition whitespace-nowrap shrink-0 sm:px-4 sm:text-sm ${
                  filter === opt
                    ? 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white shadow-sm'
                    : 'text-indigo-200/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          <span className="hidden text-xs font-semibold text-indigo-200/75 sm:inline tabular-nums">
            {visible.length} levels
          </span>
        </div>

        {/* Level grid */}
        <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6 md:grid-cols-8">
          {visible.map((lvl) => {
            const unlocked = lvl.id <= save.unlockedLevel;
            const stars = save.levelStars[lvl.id] || 0;
            const isCurrent = lvl.id === save.unlockedLevel;

            return (
              <button
                key={lvl.id}
                type="button"
                disabled={!unlocked}
                onClick={() => unlocked && onSelectLevel(lvl.id)}
                className={`group relative flex min-h-[76px] flex-col items-center justify-center rounded-2xl border p-2 transition-transform duration-150 ${
                  unlocked
                    ? isCurrent
                      ? 'border-amber-300/80 bg-gradient-to-b from-sky-500/45 to-indigo-700/75 shadow-[0_6px_18px_rgba(56,189,248,0.3)] hover:scale-[1.04] active:scale-95'
                      : 'border-indigo-300/25 bg-gradient-to-b from-indigo-500/30 to-slate-900/75 hover:border-sky-300/55 hover:scale-[1.04] active:scale-95'
                    : 'cursor-not-allowed border-white/10 bg-slate-950/45 opacity-60'
                }`}
              >
                {unlocked ? (
                  <>
                    <span className="font-display text-lg font-black text-white tabular-nums leading-none">
                      {lvl.id}
                    </span>
                    <div className="mt-1.5 flex items-center gap-0.5">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`h-3.5 w-3.5 ${
                            s <= stars
                              ? 'fill-yellow-300 text-yellow-300'
                              : 'text-indigo-200/30'
                          }`}
                        />
                      ))}
                    </div>
                    <span
                      className={`mt-1 text-[10px] font-semibold leading-none ${difficultyTone(
                        lvl.difficulty
                      )}`}
                    >
                      {lvl.difficulty}
                    </span>
                  </>
                ) : (
                  <>
                    <Lock className="h-4.5 w-4.5 text-slate-400" />
                    <span className="mt-1 text-xs font-bold text-slate-400 tabular-nums">
                      {lvl.id}
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
