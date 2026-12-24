export type OfflineStatus = 'idle' | 'checking' | 'downloading' | 'ready' | 'error';

export interface OfflineState {
  status: OfflineStatus;
  downloadedFiles: number;
  totalFiles: number;
  downloadedBytes: number;
  totalBytes: number;
  percent: number;
  version: string | null;
  completedAt: string | null;
  errorMessage: string | null;
}

interface AssetManifest {
  version: string;
  totalFiles: number;
  totalBytes: number;
  assets: string[];
  entries?: Array<{ url: string; size: number }>;
}

const DB_NAME = 'bubble_shooter_offline_db';
const DB_VERSION = 1;
const STORE_META = 'meta';
const META_KEY = 'offline_download_state';

const RAW_BASE = import.meta.env.BASE_URL || '/bubble-shooter/';
const BASE_URL = RAW_BASE.endsWith('/') ? RAW_BASE : `${RAW_BASE}/`;

const FALLBACK_ASSETS = [
  BASE_URL,
  `${BASE_URL}index.html`,
  `${BASE_URL}offline.html`,
  `${BASE_URL}manifest.json`,
  `${BASE_URL}icon-192.png`,
  `${BASE_URL}icon-512.png`,
  `${BASE_URL}icon-maskable-512.png`,
  `${BASE_URL}apple-touch-icon.png`,
  `${BASE_URL}favicon.png`,
  `${BASE_URL}favicon.ico`,
  `${BASE_URL}icon.svg`,
];

function openDB(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readMeta(): Promise<Partial<OfflineState> | null> {
  const db = await openDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_META, 'readonly');
      const store = tx.objectStore(STORE_META);
      const req = store.get(META_KEY);
      req.onsuccess = () => resolve((req.result as Partial<OfflineState>) || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeMeta(data: Partial<OfflineState>): Promise<void> {
  const db = await openDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).put(data, META_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function resolveScopeUrl(assetPath: string): string {
  try {
    if (assetPath.startsWith('/')) {
      return new URL(assetPath, window.location.origin).href;
    }
    return new URL(assetPath, window.location.href).href;
  } catch {
    return assetPath;
  }
}

async function loadAssetManifest(): Promise<AssetManifest> {
  try {
    const res = await fetch(`${BASE_URL}asset-manifest.json`, { cache: 'no-store' });
    if (res.ok) {
      const json = (await res.json()) as AssetManifest;
      if (Array.isArray(json.assets) && json.assets.length > 0) {
        return json;
      }
    }
  } catch {
    // Fallback when running in dev server where dist/asset-manifest.json isn't generated yet
  }
  return {
    version: 'dev-local',
    totalFiles: FALLBACK_ASSETS.length,
    totalBytes: 0,
    assets: FALLBACK_ASSETS,
  };
}

export async function checkOfflineReady(): Promise<OfflineState> {
  const saved = await readMeta();
  const baseIdle: OfflineState = {
    status: 'idle',
    downloadedFiles: 0,
    totalFiles: 0,
    downloadedBytes: 0,
    totalBytes: 0,
    percent: 0,
    version: saved?.version || null,
    completedAt: saved?.completedAt || null,
    errorMessage: null,
  };

  if (typeof caches === 'undefined') {
    return baseIdle;
  }

  try {
    const manifest = await loadAssetManifest();
    const cacheName = `bubble-shooter-cache-${manifest.version}`;
    const cacheKeys = await caches.keys();
    const matchingCacheName =
      cacheKeys.find((k) => k === cacheName) ||
      cacheKeys.find((k) => k.startsWith('bubble-shooter-cache-'));

    if (!matchingCacheName) {
      return { ...baseIdle, totalFiles: manifest.assets.length, totalBytes: manifest.totalBytes };
    }

    const cache = await caches.open(matchingCacheName);
    let verified = 0;
    for (const rel of manifest.assets) {
      const url = resolveScopeUrl(rel);
      const hit = await cache.match(url, { ignoreSearch: true });
      if (hit) verified++;
    }

    const allCached = verified > 0 && verified === manifest.assets.length;
    return {
      status: allCached ? 'ready' : 'idle',
      downloadedFiles: verified,
      totalFiles: manifest.assets.length,
      downloadedBytes: allCached ? manifest.totalBytes : 0,
      totalBytes: manifest.totalBytes,
      percent:
        manifest.assets.length > 0
          ? Math.round((verified / manifest.assets.length) * 100)
          : 0,
      version: manifest.version,
      completedAt: allCached ? saved?.completedAt || new Date().toISOString() : null,
      errorMessage: null,
    };
  } catch {
    return baseIdle;
  }
}

export async function downloadAllGameAssets(
  onProgress: (state: OfflineState) => void
): Promise<OfflineState> {
  if (typeof caches === 'undefined') {
    const errState: OfflineState = {
      status: 'error',
      downloadedFiles: 0,
      totalFiles: 0,
      downloadedBytes: 0,
      totalBytes: 0,
      percent: 0,
      version: null,
      completedAt: null,
      errorMessage: 'Offline caching requires HTTPS or localhost.',
    };
    onProgress(errState);
    return errState;
  }

  try {
    const manifest = await loadAssetManifest();
    const cacheName = `bubble-shooter-cache-${manifest.version}`;
    const cache = await caches.open(cacheName);
    const totalFiles = manifest.assets.length;
    const totalBytes = manifest.totalBytes || 0;

    let downloadedFiles = 0;
    let downloadedBytes = 0;
    let failedCount = 0;

    const entryMap = new Map<string, number>();
    if (manifest.entries) {
      for (const e of manifest.entries) {
        entryMap.set(e.url, e.size);
      }
    }

    onProgress({
      status: 'downloading',
      downloadedFiles: 0,
      totalFiles,
      downloadedBytes: 0,
      totalBytes,
      percent: 0,
      version: manifest.version,
      completedAt: null,
      errorMessage: null,
    });

    for (const rel of manifest.assets) {
      const fullUrl = resolveScopeUrl(rel);
      try {
        const res = await fetch(fullUrl, { cache: 'reload' });
        if (res && res.ok) {
          await cache.put(fullUrl, res.clone());
          downloadedFiles++;
          downloadedBytes += entryMap.get(rel) || 0;
        } else {
          failedCount++;
        }
      } catch {
        failedCount++;
      }

      const percent = Math.round(((downloadedFiles + failedCount) / totalFiles) * 100);
      onProgress({
        status: 'downloading',
        downloadedFiles,
        totalFiles,
        downloadedBytes,
        totalBytes,
        percent: Math.min(99, percent),
        version: manifest.version,
        completedAt: null,
        errorMessage: null,
      });
    }

    if (downloadedFiles === totalFiles && totalFiles > 0) {
      // Remove stale older game caches
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith('bubble-shooter-cache-') && k !== cacheName)
          .map((old) => caches.delete(old))
      );

      const completedAt = new Date().toISOString();
      const readyState: OfflineState = {
        status: 'ready',
        downloadedFiles,
        totalFiles,
        downloadedBytes: Math.max(downloadedBytes, totalBytes),
        totalBytes,
        percent: 100,
        version: manifest.version,
        completedAt,
        errorMessage: null,
      };
      await writeMeta(readyState);
      onProgress(readyState);
      return readyState;
    }

    const errorState: OfflineState = {
      status: 'error',
      downloadedFiles,
      totalFiles,
      downloadedBytes,
      totalBytes,
      percent: totalFiles > 0 ? Math.round((downloadedFiles / totalFiles) * 100) : 0,
      version: manifest.version,
      completedAt: null,
      errorMessage: `Saved ${downloadedFiles}/${totalFiles} files. Check your internet connection and retry.`,
    };
    onProgress(errorState);
    return errorState;
  } catch {
    const errState: OfflineState = {
      status: 'error',
      downloadedFiles: 0,
      totalFiles: 0,
      downloadedBytes: 0,
      totalBytes: 0,
      percent: 0,
      version: null,
      completedAt: null,
      errorMessage: 'Could not download offline files. Please try again online.',
    };
    onProgress(errState);
    return errState;
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
