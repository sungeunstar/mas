# MAS Build-Up Notes

## Current State

- `index.html` is the active local entry point.
- `prototype.html` is the preserved source prototype from the original project.
- `assets/` contains the copied Kenney GLB packs.
- No package install is required for the first run; the page still imports Three.js from CDN.

## Run

```powershell
npm run dev
```

Then open:

```text
http://127.0.0.1:5173/
```

## Push

```powershell
npm run push
```

This commits local changes with a timestamp message and pushes `main` to `origin`.
Git authentication runs in non-interactive mode, so it will fail instead of opening a login window if credentials are missing.

## Asset Manifest

```powershell
npm run assets:manifest
```

This scans GLB/glTF files under `assets/` and writes `assets/asset-manifest.generated.json`.
The editor should move toward this manifest instead of hard-coded model lists.
Current generation scans 5,349 GLB/glTF assets and enables 471 curated first-pass editor candidates.
Curated assets are selected by MAS-fit keywords such as buildings, roads, nature, forge/mine props, workbenches, signs, and basic characters, with per-kit caps to keep the editor usable.
Curated deploy assets are GLB-only to avoid missing external glTF texture/bin dependencies, and the editor tints flat-white fallback materials by category.

## Deploy

```powershell
npm run deploy:prepare
npx vercel deploy dist --prod --yes --public
```

The deploy prep step creates a lightweight `dist/` containing `index.html`, the generated manifest, and curated enabled assets only.

## Controls

- `WASD` / arrow keys: move the character
- drag: orbit camera
- scroll: zoom
- `E`: open or close the map editor
- editor click: place selected object
- editor click on placed object: select it
- `R`: rotate selected object by 45 degrees
- `[` / `]`: scale selected object
- arrow keys while object is selected: nudge object
- `G`: toggle snap grid
- `P`: toggle play/edit behavior
- `SET VILLAGE` / `SET MINE` / `SET FORGE`: set the moving ore bundle path point from the selected object or current terrain cursor
- `NEW BRIEF`: restart the village-to-mine-to-forge workflow simulation
- `PAUSE` / `RESUME`: pause or continue the workflow clock
- `1X` / `2X` / `4X`: change workflow simulation speed
- `DEMO`: replay sample city-server events into the observer HUD and workflow state
- `COLLIDER`: add a circular collision marker at the selected object, terrain cursor, or player
- `COL -` / `COL +`: shrink or grow the selected/latest collision marker
- `BLOCK` / `PASS`: toggle whether the selected/latest collision marker blocks player movement
- `Ctrl+S`: save the current map to browser local storage
- `SAVE FILE` / `LOAD FILE`: write or read `maps/default.json` through the local dev server
- `Ctrl+D`: duplicate selected object
- `Delete` / `Backspace`: undo last placed object

## Editor Upgrades

- Model loads are cached and cloned, so repeated placement no longer reloads the same GLB each time.
- Placed objects can be selected, scaled, rotated, nudged, duplicated, deleted, saved, loaded, imported, and exported.
- Exported maps now include metadata and compact path aliases (`RF`, `SV`, `FA`, `MC`).
- Exported maps include workflow points for the moving ore bundle.
- The editor has snap-grid feedback and a visible selection outline.
- Placed objects contribute simple circular collision to the player traversal pass.
- The workflow HUD now has a stateful brief simulation instead of a passive looping animation.
- The editor now starts from a flat blank-map canvas rather than a pre-authored village road layout.
- The asset picker loads `assets/asset-manifest.generated.json`, supports category tabs, search, curated/all filtering, and stores `assetId` in exported map data.
- Selecting an asset now shows a small rotating 3D preview in the editor panel.
- Walkable map bounds can be edited with `BOUNDS A` / `BOUNDS B` and are saved/exported with the map JSON.
- Circular collision markers can be authored in the editor and are saved/exported with the map JSON.
- Maps can now be saved to and loaded from `maps/default.json` while the dev server is running.
- The observer HUD can replay `/api/events/demo` to show how city events drive workflow state.

## Next Build-Up Targets

1. Split `index.html` into `src/` modules once local `three` and `vite` dependencies are installed.
2. Add a server-side save endpoint so maps can be written to a checked-in JSON file instead of browser local storage.
3. Replace circular editor colliders with mesh-aware or author-defined collider data.
4. Add event simulation: brief arrives in village, ore moves to forge, forge work lights animate.
5. Rewrite the old Godot/Steam planning docs around the current web-platform direction.
