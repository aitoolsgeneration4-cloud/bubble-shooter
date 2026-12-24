import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

const BASE_PATH = '/bubble-shooter/';

function walkDir(dir: string, baseDir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDir(full, baseDir, out);
    } else {
      const rel = path.relative(baseDir, full).replace(/\\/g, '/');
      out.push(rel);
    }
  }
  return out;
}

function toBaseUrl(relPath: string): string {
  const cleanRel = relPath.replace(/^\/+/, '').trim();
  const cleanBase = `/${BASE_PATH.replace(/^\/+|\/+$/g, '')}/`;
  return `${cleanBase}${cleanRel}`.replace(/\/{2,}/g, '/');
}

function copyUnbundledSrcAssets(): Plugin {
  return {
    name: 'copy-unbundled-src-assets',
    apply: 'build',
    closeBundle(error?: Error): void {
      if (error) return;
      const distDir = path.resolve(__dirname, 'dist');
      const srcAssets = path.resolve(__dirname, 'src/assets');
      const distAssets = path.resolve(distDir, 'src/assets');
      if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
        fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
      }
    },
  };
}

function offlineAssetManifest(): Plugin {
  return {
    name: 'offline-asset-manifest',
    apply: 'build',
    closeBundle(error?: Error): void {
      if (error) return;
      const distDir = path.resolve(__dirname, 'dist');
      if (!fs.existsSync(distDir)) return;

      const excluded = new Set([
        'asset-manifest.json',
        'service-worker.js',
        '.nojekyll',
      ]);

      const rawFiles = walkDir(distDir, distDir)
        .filter((rel) => !excluded.has(rel) && !rel.endsWith('.map'))
        .sort();

      const hash = crypto.createHash('sha256');
      for (const rel of rawFiles) {
        hash.update(rel);
        const stat = fs.statSync(path.join(distDir, rel));
        hash.update(String(stat.size));
      }
      const version = hash.digest('hex').slice(0, 12);

      const files = [BASE_PATH, ...rawFiles.map((rel) => toBaseUrl(rel))];

      let totalBytes = 0;
      const assetEntries = rawFiles.map((rel) => {
        const size = fs.statSync(path.join(distDir, rel)).size;
        totalBytes += size;
        return { url: toBaseUrl(rel), size };
      });
      const indexEntry = assetEntries.find((e) => e.url === toBaseUrl('index.html'));

      fs.writeFileSync(
        path.join(distDir, 'asset-manifest.json'),
        JSON.stringify(
          {
            version,
            base: BASE_PATH,
            totalFiles: files.length,
            totalBytes,
            assets: files,
            entries: [
              { url: BASE_PATH, size: indexEntry?.size || 0 },
              ...assetEntries,
            ],
          },
          null,
          2
        )
      );

      const swPath = path.join(distDir, 'service-worker.js');
      if (fs.existsSync(swPath)) {
        let sw = fs.readFileSync(swPath, 'utf8');
        sw = sw.replace(/__CACHE_VERSION__/g, version);
        sw = sw.replace(
          /\/\* __PRECACHE_MANIFEST__ \*\/ \[[\s\S]*?\];|__PRECACHE_MANIFEST__/g,
          `${JSON.stringify(files, null, 2)};`
        );
        // Clean up any accidental double semicolon if replacing bare token before ";"
        sw = sw.replace(/;\s*;/g, ';');
        fs.writeFileSync(swPath, sw);
      }
    },
  };
}

export default defineConfig(() => {
  return {
    base: BASE_PATH,
    plugins: [
      react(),
      tailwindcss(),
      copyUnbundledSrcAssets(),
      offlineAssetManifest(),
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
