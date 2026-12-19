import React, { useState } from 'react';
import { Check, Coins, Gift, X } from 'lucide-react';
import { DAILY_REWARDS } from '../game/constants';
import { canClaimDailyReward, getNextDailyDay } from '../game/storage';
import type { SaveData } from '../game/types';
import { BubbleBadge } from './BubbleBadge';

interface Props {
  save: SaveData;
  onClaim: () => {
    coins: number;
    booster?: string;
    boosterCount?: number;
  } | null;
  onClose: () => void;
}

export const DailyRewardsModal: React.FC<Props> = ({ save, onClaim, onClose }) => {
  const available = canClaimDailyReward(save);
  const targetDay = getNextDailyDay(save);
  const [claimedMessage, setClaimedMessage] = useState<string | null>(null);

  const handleClaim = () => {
    const res = onClaim();
    if (!res) return;
    if (res.booster && res.boosterCount) {
      setClaimedMessage(`Claimed ${res.coins} Coins + ${res.boosterCount} ${res.booster}!`);
    } else {
      setClaimedMessage(`Claimed ${res.coins} Coins!`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="animate-modal-pop w-full max-w-md rounded-3xl border border-indigo-300/30 bg-gradient-to-b from-[#172159] to-[#0f163b] p-5 shadow-2xl sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
              <Gift className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-black text-white">
                Daily Rewards
              </h2>
              <p className="text-xs font-medium text-indigo-200/80">
                Streak Day {save.dailyStreak} · Come back daily for bonuses
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close daily rewards"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-indigo-200 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
          {DAILY_REWARDS.map((r) => {
            const isClaimed = available
              ? r.day < targetDay
              : r.day <= targetDay;
            const isToday = available && r.day === targetDay;
            const isDay7 = r.day === 7;

            return (
              <div
                key={r.day}
                className={`relative flex flex-col items-center justify-between rounded-2xl border p-2.5 text-center ${
                  isDay7 ? 'col-span-3 flex-row justify-around sm:col-span-2' : ''
                } ${
                  isToday
                    ? 'border-amber-300 bg-gradient-to-b from-amber-500/30 to-orange-700/35 shadow-[0_0_20px_rgba(251,191,36,0.28)]'
                    : isClaimed
                      ? 'border-emerald-400/35 bg-emerald-500/15'
                      : 'border-white/10 bg-white/5'
                }`}
              >
                <span className="text-[11px] font-bold text-indigo-100">
                  Day {r.day}
                </span>

                <div className="my-1.5 flex items-center justify-center gap-1">
                  <Coins className="h-5 w-5 text-amber-300" />
                  {r.booster && <BubbleBadge kind={r.booster} size={24} />}
                </div>

                <span className="text-[11px] font-extrabold text-amber-100 tabular-nums">
                  {r.coins}
                  {r.booster && r.boosterCount ? ` +${r.boosterCount}` : ''}
                </span>

                {isClaimed && (
                  <div className="absolute right-1.5 top-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-emerald-500 text-white">
                    <Check className="h-3 w-3 stroke-[3]" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {claimedMessage && (
          <p className="mt-4 text-center text-sm font-bold text-emerald-300">
            {claimedMessage}
          </p>
        )}

        <button
          type="button"
          disabled={!available}
          onClick={handleClaim}
          className={`mt-5 w-full rounded-2xl py-3 font-display text-base font-black tracking-wide transition ${
            available
              ? 'border-b-4 border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950 shadow-lg hover:brightness-105 active:translate-y-0.5'
              : 'cursor-not-allowed bg-white/10 text-indigo-200/70'
          }`}
        >
          {available ? `Claim Day ${targetDay} Reward` : 'Come Back Tomorrow'}
        </button>
      </div>
    </div>
  );
};
