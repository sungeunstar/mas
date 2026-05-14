#!/usr/bin/env node
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dist = path.join(root, 'dist');
const manifestPath = path.join(root, 'assets', 'asset-manifest.generated.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

rmSync(dist, { recursive: true, force: true });
mkdirSync(path.join(dist, 'assets'), { recursive: true });

copyFileSync(path.join(root, 'index.html'), path.join(dist, 'index.html'));

const enabledAssets = manifest.assets.filter(asset => asset.enabled);
const deployManifest = {
  ...manifest,
  generatedAt: new Date().toISOString(),
  summary: {
    total: enabledAssets.length,
    enabled: enabledAssets.length,
    disabled: 0,
  },
  assets: enabledAssets.map(asset => ({ ...asset, enabled: true, editor: { ...asset.editor, placeable: true } })),
};

for (const asset of enabledAssets) {
  const from = path.join(root, asset.path);
  const to = path.join(dist, asset.path);
  if (!existsSync(from)) continue;
  mkdirSync(path.dirname(to), { recursive: true });
  copyFileSync(from, to);
}

writeFileSync(path.join(dist, 'assets', 'asset-manifest.generated.json'), `${JSON.stringify(deployManifest, null, 2)}\n`);

writeFileSync(path.join(dist, 'vercel.json'), `${JSON.stringify({
  cleanUrls: true,
  headers: [
    {
      source: '/assets/(.*)',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
    },
    {
      source: '/assets/asset-manifest.generated.json',
      headers: [{ key: 'Cache-Control', value: 'no-store' }],
    },
  ],
}, null, 2)}\n`);

console.log(`Prepared dist with ${enabledAssets.length} curated assets.`);
