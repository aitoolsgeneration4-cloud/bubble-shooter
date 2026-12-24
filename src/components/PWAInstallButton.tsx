import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface Props {
  compact?: boolean;
  alwaysShowGuideFallback?: boolean;
}

export const PWAInstallButton: React.FC<Props> = ({
  compact = false,
  alwaysShowGuideFallback = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const showButton = isInstallable || isIOS || alwaysShowGuideFallback;
  if (!showButton) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={`flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 font-bold text-white shadow-lg shadow-sky-900/40 transition-transform duration-150 hover:brightness-110 active:scale-95 whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-2 text-xs' : 'w-full px-4 py-2.5 text-sm'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        Install Game
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="animate-modal-pop w-full max-w-sm rounded-3xl border border-sky-300/30 bg-gradient-to-b from-[#17235c] to-[#0e1538] p-6 text-left shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={`${import.meta.env.BASE_URL}icon-192.png`}
                  alt="Bubble Shooter App Icon"
                  className="h-14 w-14 rounded-2xl border border-white/25 shadow-lg shrink-0"
                />
                <div>
                  <h3 className="font-display text-lg font-black text-white leading-tight">
                    Install Bubble Shooter
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-sky-200/85">
                    Home screen app · Works offline
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="rounded-lg p-1.5 text-indigo-200 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs leading-relaxed text-indigo-100/90 sm:text-sm">
              {isIOS ? (
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                  <div className="mb-1 flex items-center gap-1.5 font-bold text-white">
                    <Smartphone className="h-4 w-4 text-sky-300" />
                    iPhone / iPad (Safari)
                  </div>
                  <p>
                    1. Tap the <strong className="text-white">Share</strong> button in Safari.
                    <br />
                    2. Choose <strong className="text-white">Add to Home Screen</strong>.
                    <br />
                    3. Tap <strong className="text-white">Add</strong> — the Bubble Shooter icon appears on your home screen.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                  <div className="mb-1 flex items-center gap-1.5 font-bold text-white">
                    <Smartphone className="h-4 w-4 text-emerald-300" />
                    Android / Windows (Chrome or Edge)
                  </div>
                  <p>
                    1. Open the browser menu (<strong className="text-white">⋮</strong> top-right).
                    <br />
                    2. Tap <strong className="text-white">Install app</strong> or{' '}
                    <strong className="text-white">Add to Home screen</strong>.
                    <br />
                    3. Launch anytime from the Bubble Shooter icon.
                  </p>
                </div>
              )}

              <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-3 text-xs text-emerald-100">
                <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                <span>
                  Open the game once with internet. All 120 levels, sounds, stages, and icons save automatically so you can open and play anytime without internet.
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
