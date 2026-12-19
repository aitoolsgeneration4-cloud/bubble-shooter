import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

function walkDir(dir: string, baseDir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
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

export default defineConfig(() => {
  return {
    // Relative base path guarantees zero white-screen asset 404s on GitHub Pages subfolders
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so relative URLs resolve in production builds
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Emits dist/asset-manifest.json and injects exact built files + version into dist/service-worker.js
      {
        name: 'offline-asset-manifest',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          if (!fs.existsSync(distDir)) return;

          const excluded = new Set([
            'service-worker.js',
            'asset-manifest.json',
            '.nojekyll',
          ]);

          const files = walkDir(distDir, distDir)
            .filter((rel) => !excluded.has(rel) && !rel.endsWith('.map'))
            .sort();

          const hash = crypto.createHash('sha256');
          for (const rel of files) {
            hash.update(rel);
            const stat = fs.statSync(path.join(distDir, rel));
            hash.update(String(stat.size));
          }
          const version = hash.digest('hex').slice(0, 12);

          const assetsWithRoot = ['./', ...files.map((f) => `./${f}`)];

          // Calculate total bytes for UI download progress
          let totalBytes = 0;
          const assetEntries = files.map((f) => {
            const size = fs.statSync(path.join(distDir, f)).size;
            totalBytes += size;
            return { url: `./${f}`, size };
          });

          fs.writeFileSync(
            path.join(distDir, 'asset-manifest.json'),
            JSON.stringify(
              {
                version,
                totalFiles: assetEntries.length + 1,
                totalBytes,
                assets: ['./', ...files.map((f) => `./${f}`)],
                entries: [{ url: './', size: assetEntries.find((e) => e.url === './index.html')?.size || 0 }, ...assetEntries],
              },
              null,
              2
            )
          );

          const swPath = path.join(distDir, 'service-worker.js');
          if (fs.existsSync(swPath)) {
            let sw = fs.readFileSync(swPath, 'utf8');
            sw = sw.replace('__CACHE_VERSION__', version);
            sw = sw.replace(
              /\/\* __PRECACHE_ASSETS__ \*\/ \[[\s\S]*?\];/,
              `${JSON.stringify(assetsWithRoot, null, 2)};`
            );
            fs.writeFileSync(swPath, sw);
          }
        },
      },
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
