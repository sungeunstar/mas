#!/usr/bin/env node
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const assetsRoot = path.join(root, 'assets');
const outputPath = path.join(assetsRoot, 'asset-manifest.generated.json');
const exts = new Set(['.glb', '.gltf']);

const curatedKits = new Set([
  'Fantasy Town Kit',
  'Building Kit',
  'Modular Buildings',
  'City Kit - Industrial',
  'City Kit - Roads',
  'Road Pack',
  'Nature Kit',
  'Nature Kit (Classic)',
  'Survival Kit',
  'Mini Characters 1',
  'Blocky Characters',
  'Modular Dungeon Kit',
  'Retro Medieval Kit',
]);

function walk(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name.toLowerCase().includes('archive')) continue;
      walk(full, files);
    } else if (exts.has(path.extname(entry.name).toLowerCase())) {
      files.push(full);
    }
  }
  return files;
}

function slug(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
}

function getKit(parts) {
  const assetsIndex = parts.findIndex(part => part === '3D assets');
  if (assetsIndex >= 0 && parts[assetsIndex + 1]) return parts[assetsIndex + 1];
  return parts[1] || 'unknown';
}

function classify(kit, file) {
  const text = `${kit} ${file}`.toLowerCase();
  if (text.includes('character')) return ['character', 'npc'];
  if (text.includes('road') || text.includes('path') || text.includes('bridge')) return ['terrain', 'road'];
  if (text.includes('tree') || text.includes('rock') || text.includes('grass') || text.includes('nature')) return ['nature', 'environment'];
  if (text.includes('forge') || text.includes('factory') || text.includes('industrial') || text.includes('pipe') || text.includes('cog')) return ['building', 'forge'];
  if (text.includes('building') || text.includes('town') || text.includes('house') || text.includes('roof') || text.includes('wall')) return ['building', 'structure'];
  if (text.includes('dungeon') || text.includes('medieval') || text.includes('mine') || text.includes('stone')) return ['building', 'mine'];
  if (text.includes('fire') || text.includes('smoke') || text.includes('torch')) return ['fx', 'light'];
  return ['prop', 'misc'];
}

function labelFromFile(file) {
  return path
    .basename(file, path.extname(file))
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, char => char.toUpperCase());
}

function toAsset(file) {
  const rel = path.relative(root, file).replaceAll(path.sep, '/');
  const parts = rel.split('/');
  const kit = getKit(parts);
  const name = path.basename(file);
  const [category, subcategory] = classify(kit, name);
  const size = statSync(file).size;
  const enabled = curatedKits.has(kit);
  const id = slug(`${category}.${subcategory}.${kit}.${path.basename(name, path.extname(name))}`);

  return {
    id,
    label: labelFromFile(name),
    category,
    subcategory,
    kit,
    path: rel,
    format: path.extname(name).slice(1).toLowerCase(),
    tags: [...new Set([category, subcategory, kit, ...path.basename(name, path.extname(name)).split(/[-_]/)])]
      .map(tag => tag.toLowerCase().replace(/[^a-z0-9]+/g, '-'))
      .filter(Boolean),
    size,
    enabled,
    defaultScale: category === 'character' ? 1 : 2,
    collider: category === 'terrain' || category === 'fx' ? null : { type: 'circle', radius: 2 },
    editor: {
      placeable: enabled,
      snap: category !== 'nature',
    },
  };
}

const assets = walk(assetsRoot).map(toAsset).sort((a, b) => a.id.localeCompare(b.id));
const enabledCount = assets.filter(asset => asset.enabled).length;

const manifest = {
  version: 1,
  generatedAt: new Date().toISOString(),
  sourceRoot: 'assets',
  policy: {
    runtimeFormat: ['glb', 'gltf'],
    loading: 'manifest-first',
    zipSourcesTracked: false,
    curatedOnlyInEditorByDefault: true,
  },
  summary: {
    total: assets.length,
    enabled: enabledCount,
    disabled: assets.length - enabledCount,
  },
  assets,
};

writeFileSync(outputPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Generated ${path.relative(root, outputPath)} (${assets.length} assets, ${enabledCount} enabled)`);
