import React, { useEffect, useState } from 'react';
import { CheckCircle2, CloudDownload, Loader2, RefreshCw, WifiOff } from 'lucide-react';
import {
  checkOfflineReady,
  downloadAllGameAssets,
  formatBytes,
  type OfflineState,
} from '../game/offlineManager';

interface Props {
  compact?: boolean;
}

const INITIAL_STATE: OfflineState = {
  status: 'checking',
  downloadedFiles: 0,
  totalFiles: 0,
  downloadedBytes: 0,
  totalBytes: 0,
  percent: 0,
  version: null,
  completedAt: null,
  errorMessage: null,
};

export const OfflineDownloadButton: React.FC<Props> = ({ compact = false }) => {
  const [state, setState] = useState<OfflineState>(INITIAL_STATE);

  useEffect(() => {
    let active = true;
    void checkOfflineReady().then((res) => {
      if (active) setState(res);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleDownload = async () => {
    if (state.status === 'downloading') return;
    await downloadAllGameAssets((next) => setState(next));
  };

  const sizeLabel = formatBytes(state.totalBytes);

  if (compact) {
    if (state.status === 'ready') {
      return (
        <div className="flex w-full max-w-[320px] items-center justify-between gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-2.5 text-xs text-emerald-100 backdrop-blur-sm">
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
            <span>
              Offline Ready
              <span className="font-semibold text-emerald-200/80 tabular-nums">
                {' '}
                · {state.downloadedFiles}/{state.totalFiles} files
                {sizeLabel ? ` · ${sizeLabel}` : ''}
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleDownload()}
            title="Re-verify and refresh offline files"
            aria-label="Refresh offline files"
            className="rounded-lg p-1 text-emerald-200 transition hover:bg-emerald-500/25 active:scale-95"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      );
    }

    if (state.status === 'downloading') {
      return (
        <div className="w-full max-w-[320px] rounded-2xl border border-sky-300/35 bg-sky-950/55 px-3.5 py-2.5 backdrop-blur-sm">
          <div className="flex items-center justify-between text-xs font-bold text-sky-100">
            <span className="flex items-center gap-1.5">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-300" />
              Downloading game…
            </span>
            <span className="tabular-nums">
              {state.percent}% · {state.downloadedFiles}/{state.totalFiles}
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-900">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-[width] duration-150"
              style={{ width: `${state.percent}%` }}
            />
          </div>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={() => void handleDownload()}
        className="flex w-full max-w-[320px] items-center justify-center gap-2 rounded-2xl border border-sky-300/30 bg-sky-500/20 px-4 py-2.5 text-xs font-bold text-sky-100 backdrop-blur-sm transition hover:bg-sky-500/30 active:scale-95"
      >
        <CloudDownload className="h-4 w-4 shrink-0 text-sky-300" />
        <span>
          Download Game for Offline Play
          {sizeLabel ? ` (${sizeLabel})` : ''}
        </span>
      </button>
    );
  }

  // Full Settings panel card
  return (
    <div
      className={`rounded-2xl border p-3.5 ${
        state.status === 'ready'
          ? 'border-emerald-400/35 bg-emerald-500/12'
          : state.status === 'error'
            ? 'border-rose-400/35 bg-rose-500/10'
            : 'border-sky-300/25 bg-sky-500/10'
      }`}
    >
      <div className="flex items-center gap-3">
        <img
          src={`${import.meta.env.BASE_URL}icon-192.png`}
          alt="Bubble Shooter icon"
          className="h-11 w-11 rounded-xl border border-white/20 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
            {state.status === 'ready' ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
                Offline Ready
              </>
            ) : (
              <>
                <WifiOff className="h-4 w-4 text-sky-300 shrink-0" />
                Offline Game Download
              </>
            )}
          </div>
          <p className="mt-0.5 text-[11px] leading-snug text-indigo-100/80 tabular-nums">
            {state.status === 'ready'
              ? `${state.downloadedFiles}/${state.totalFiles} files cached${sizeLabel ? ` · ${sizeLabel}` : ''}. Safe to play without internet.`
              : state.status === 'downloading'
                ? `Caching ${state.downloadedFiles}/${state.totalFiles} files (${state.percent}%)…`
                : state.status === 'error'
                  ? state.errorMessage || 'Download incomplete. Please retry online.'
                  : 'Save all game files, levels, icons, and assets to play completely offline.'}
          </p>
        </div>
      </div>

      {state.status === 'downloading' && (
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-950/70">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-[width] duration-150"
            style={{ width: `${state.percent}%` }}
          />
        </div>
      )}

      <button
        type="button"
        disabled={state.status === 'downloading'}
        onClick={() => void handleDownload()}
        className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-black transition ${
          state.status === 'downloading'
            ? 'cursor-wait bg-sky-500/30 text-sky-100'
            : state.status === 'ready'
              ? 'border border-emerald-400/35 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30'
              : 'bg-gradient-to-r from-sky-400 to-emerald-400 text-slate-950 hover:brightness-105 active:scale-95'
        }`}
      >
        {state.status === 'downloading' ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Downloading {state.percent}%
          </>
        ) : state.status === 'ready' ? (
          <>
            <RefreshCw className="h-3.5 w-3.5" />
            Verify Offline Files
          </>
        ) : (
          <>
            <CloudDownload className="h-4 w-4" />
            Download Game{sizeLabel ? ` (${sizeLabel})` : ''}
          </>
        )}
      </button>
    </div>
  );
};
