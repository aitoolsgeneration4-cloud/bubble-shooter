import React, { useState } from 'react';
import { Check, Coins, ShoppingBag, X } from 'lucide-react';
import { BOOSTER_COSTS, CANNON_SKINS } from '../game/constants';
import type { CannonSkinId, SaveData, SpecialBubble } from '../game/types';
import { BubbleBadge } from './BubbleBadge';

interface Props {
  save: SaveData;
  onBuyBooster: (kind: SpecialBubble, cost: number, qty?: number) => boolean;
  onBuyBundle: () => boolean;
  onSelectOrBuySkin: (skinId: CannonSkinId) => boolean;
  onClose: () => void;
}

export const ShopModal: React.FC<Props> = ({
  save,
  onBuyBooster,
  onBuyBundle,
  onSelectOrBuySkin,
  onClose,
}) => {
  const [tab, setTab] = useState<'boosters' | 'skins'>('boosters');
  const [toast, setToast] = useState<string | null>(null);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1600);
  };

  const boosterItems: Array<{
    kind: SpecialBubble;
    title: string;
    desc: string;
    cost: number;
    owned: number;
  }> = [
    {
      kind: 'bomb',
      title: 'Bomb Bubble',
      desc: 'Blasts a wide cluster around impact.',
      cost: BOOSTER_COSTS.bomb,
      owned: save.boosters.bomb,
    },
    {
      kind: 'rainbow',
      title: 'Rainbow Bubble',
      desc: 'Matches any color to trigger giant pops.',
      cost: BOOSTER_COSTS.rainbow,
      owned: save.boosters.rainbow,
    },
    {
      kind: 'fireball',
      title: 'Fireball Power',
      desc: 'Blazes straight through every bubble in its path.',
      cost: BOOSTER_COSTS.fireball,
      owned: save.boosters.fireball,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="animate-modal-pop flex max-h-[88vh] w-full max-w-md flex-col rounded-3xl border border-indigo-300/30 bg-gradient-to-b from-[#172159] to-[#0f163b] shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 p-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-fuchsia-500/20 text-fuchsia-300">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-black text-white">Shop</h2>
              <p className="flex items-center gap-1 text-xs font-bold text-amber-300 tabular-nums">
                <Coins className="h-3.5 w-3.5" />
                {save.coins.toLocaleString()} Coins
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close shop"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-indigo-200 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 pt-4">
          <div className="flex rounded-xl bg-slate-950/45 p-1">
            <button
              type="button"
              onClick={() => setTab('boosters')}
              className={`flex-1 rounded-lg py-2 text-sm font-bold transition ${
                tab === 'boosters'
                  ? 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white'
                  : 'text-indigo-200/80 hover:text-white'
              }`}
            >
              Power-Ups
            </button>
            <button
              type="button"
              onClick={() => setTab('skins')}
              className={`flex-1 rounded-lg py-2 text-sm font-bold transition ${
                tab === 'skins'
                  ? 'bg-gradient-to-r from-fuchsia-500 to-indigo-500 text-white'
                  : 'text-indigo-200/80 hover:text-white'
              }`}
            >
              Cannons
            </button>
          </div>
        </div>

        <div className="nice-scroll flex-1 overflow-y-auto p-5">
          {tab === 'boosters' ? (
            <div className="space-y-3">
              {boosterItems.map((item) => {
                const canBuy = save.coins >= item.cost;
                return (
                  <div
                    key={item.kind}
                    className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-3.5"
                  >
                    <BubbleBadge kind={item.kind} size={46} className="shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <h3 className="font-display text-sm font-extrabold text-white">
                          {item.title}
                        </h3>
                        <span className="text-xs font-semibold text-indigo-200/75 tabular-nums">
                          Owned {item.owned}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-indigo-100/75">
                        {item.desc}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => {
                        if (onBuyBooster(item.kind, item.cost, 1)) {
                          flash(`Bought +1 ${item.title}`);
                        }
                      }}
                      className={`flex min-w-[76px] items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-black tabular-nums transition whitespace-nowrap shrink-0 ${
                        canBuy
                          ? 'bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950 hover:brightness-105 active:scale-95'
                          : 'cursor-not-allowed bg-white/10 text-slate-400'
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5" />
                      {item.cost}
                    </button>
                  </div>
                );
              })}

              {/* Triple Power Bundle */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300/35 bg-gradient-to-r from-indigo-900/70 to-purple-900/70 p-4">
                <div>
                  <h3 className="font-display text-sm font-extrabold text-amber-200">
                    Pop Starter Bundle
                  </h3>
                  <p className="mt-0.5 text-xs text-indigo-100/85">
                    1 Bomb · 1 Rainbow · 1 Fireball (Save 70 Coins)
                  </p>
                </div>
                <button
                  type="button"
                  disabled={save.coins < BOOSTER_COSTS.starterPack}
                  onClick={() => {
                    if (onBuyBundle()) flash('Starter Bundle added!');
                  }}
                  className={`flex min-w-[76px] items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-black tabular-nums transition whitespace-nowrap shrink-0 ${
                    save.coins >= BOOSTER_COSTS.starterPack
                      ? 'bg-gradient-to-b from-emerald-300 to-emerald-600 text-slate-950 hover:brightness-105 active:scale-95'
                      : 'cursor-not-allowed bg-white/10 text-slate-400'
                  }`}
                >
                  <Coins className="h-3.5 w-3.5" />
                  {BOOSTER_COSTS.starterPack}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {CANNON_SKINS.map((skin) => {
                const owned = save.unlockedSkins.includes(skin.id);
                const active = save.activeSkin === skin.id;
                const canAfford = save.coins >= skin.cost;

                return (
                  <div
                    key={skin.id}
                    className={`flex items-center gap-3.5 rounded-2xl border p-3.5 ${
                      active
                        ? 'border-sky-300/60 bg-sky-500/15'
                        : 'border-white/10 bg-white/5'
                    }`}
                  >
                    {/* Mini live SVG preview of cannon barrel */}
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15"
                      style={{ backgroundColor: skin.baseColor }}
                    >
                      <div
                        className="h-8 w-4 rounded-md border border-white/40"
                        style={{
                          background: `linear-gradient(180deg, ${skin.barrelTop}, ${skin.barrelMid}, ${skin.barrelDark})`,
                        }}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-sm font-extrabold text-white">
                        {skin.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-indigo-100/75">
                        {skin.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!owned && !canAfford}
                      onClick={() => {
                        if (onSelectOrBuySkin(skin.id)) {
                          flash(owned ? `${skin.name} equipped` : `Unlocked ${skin.name}!`);
                        }
                      }}
                      className={`flex min-w-[78px] items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-black transition whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/50'
                          : owned
                            ? 'bg-sky-500 text-white hover:brightness-110 active:scale-95'
                            : canAfford
                              ? 'bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950 hover:brightness-105 active:scale-95'
                              : 'cursor-not-allowed bg-white/10 text-slate-400'
                      }`}
                    >
                      {active ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> Active
                        </>
                      ) : owned ? (
                        'Equip'
                      ) : (
                        <>
                          <Coins className="h-3.5 w-3.5" /> {skin.cost}
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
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
