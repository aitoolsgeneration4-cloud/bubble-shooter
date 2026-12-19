import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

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
      const swPath = path.resolve(distDir, 'service-worker.js');
      if (!fs.existsSync(distDir)) return;

      const files: string[] = [];
      const walk = (dir: string, prefix = ''): void => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
          if (rel === 'asset-manifest.json' || rel === 'service-worker.js') continue;
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            walk(full, rel);
          } else {
            files.push(`/bubble-shooter/${rel}`);
          }
        }
      };
      walk(distDir);

      const version = crypto
        .createHash('sha256')
        .update(files.join('\n'))
        .digest('hex')
        .slice(0, 12);

      fs.writeFileSync(
        path.join(distDir, 'asset-manifest.json'),
        JSON.stringify({ version, files }, null, 2)
      );

      if (fs.existsSync(swPath)) {
        const swContent = fs.readFileSync(swPath, 'utf8');
        const updated = swContent
          .replace(/__CACHE_VERSION__/g, version)
          .replace(/__PRECACHE_MANIFEST__/g, JSON.stringify(files));
        fs.writeFileSync(swPath, updated, 'utf8');
      }
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    copyUnbundledSrcAssets(),
    offlineAssetManifest(),
  ],
  base: '/bubble-shooter/',
});
