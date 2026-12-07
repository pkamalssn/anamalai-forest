# Anamalai forest

An explorable 3D forest inspired by Tamil Nadu's Anamalai hills. Built with Three.js, photographic material maps, and procedural vegetation.

**[Explore the live forest](https://anamalai-forest.vercel.app)**

![The forest trail in morning light](docs/screenshot.png)

The forest deploys as a static site on Vercel from the `dist/` folder.

Start with [current status](docs/STATUS.md). Agents must read [AGENTS.md](AGENTS.md). Contributors should follow [the Git workflow](CONTRIBUTING.md).

## Run locally

Requirements: Python 3 to serve files, Node.js 22 or later for checks, and a browser with WebGL 2.

```sh
python -m http.server 8080 --directory dist
```

Open http://localhost:8080. There is no dependency installation or build step. All runtime textures and Three.js files are included. `dist/` is authored source and must remain tracked.

## Check the project

```sh
npm test
```

This checks module syntax, local references, asset hashes, current text, the history backup, geometry, instance buffers, and app startup and controls in a simulated runtime. It does not verify GPU shader compilation, visual quality, or device frame rates.

For visual checks, install the one development dependency and render the named camera views in a headless Chrome with a real GPU:

```sh
npm install
python -m http.server 8080 --directory dist &
npm run shots -- shots/latest --views entrance,mid,up,far --bench
```

The tool drives `window.__forestDebug`, which renders a frame on demand even in a hidden tab, and prints triangle counts, draw calls, shader errors and frame times. Look at the images before claiming a visual result.

## Controls

- Drag to look; WASD or arrow keys to walk; Shift for a faster pace.
- On touch devices, use the movement circle.
- Follow the trail starts a guided walk. Reset returns to the entrance.
- Choose morning, mist, or evening, and High detail or Balanced.
- H hides the controls. Sound is optional, synthesized ambience.

## Scene and files

The world contains 3,808 trees of mixed sizes, 18,000 fern placements, 140,000 grass clumps with nine blades each, and 6,200 shrubs. Detail and visibility change with distance. These placement totals are not the number drawn in every frame.

Trees use twelve variants and three detail levels with shared crown positions. High detail uses 4K bark and leaf color maps, a 4K leaf alpha map, and 2K bark, leaf and forest-floor surface maps. Balanced uses 1K maps. Analytic height fog adds distance haze. Sun shafts are world-space instanced quads in the crown band, not a screen-space effect. The final pass adds a subtle bloom, a gentle tone curve and tone mapping.

| File | Purpose |
| --- | --- |
| `dist/forest.js` | Rendering, movement, controls, and audio |
| `dist/lib/geometry.js` | Geometry and seeded tree placement |
| `dist/lib/world.js` | Vegetation populations, detail selection, and scenery |
| `dist/lib/materials.js` | Texture loading and material shaders |
| `dist/lib/post.js` | Multisampling, bloom, tone curve and tone mapping |
| `dist/lib/fog.js` | World-space height fog |
| `dist/lib/atmosphere.js` | Procedural sky, sun glow and suspended particles |
| `dist/lib/lightshafts.js` | World-space sun shafts |
| `scripts/screenshot.mjs` | Headless screenshot and frame time tool |
| `dist/lib/lightshafts.js` | World-space sun shafts in the crown band |
| `dist/assets/manifest.json` | Asset provenance, portable paths, and hashes |
| `.openai/hosting.json` | Existing Site identity and static directory |

## Accuracy and assets

This is an imagined forest, not a mapped trail or botanical survey. The photographed Pachira foliage is a visual proxy, not a verified Anamalai-native species.

Textures are CC0 assets from Poly Haven. See [asset sources](ASSET_SOURCES.md). Three.js r180 retains its [MIT license](dist/vendor/LICENSE). The only local vendor change is punctuation in two documentation comments; runtime code is unchanged.

## History and releases

[CHANGELOG.md](CHANGELOG.md) records changes. [Current status](docs/STATUS.md) records live code, validation evidence, repository sync, and next work. Update the affected documents in the same change as the code.

[Resume instructions](docs/RESUME.md) record the active task and recovery procedure. Agents checkpoint and push coherent work slices, at most 15 minutes apart during active editing. A chat interruption can still occur; the repo holds the task state needed to continue.

The [original history bundle](history/README.md) preserves the first two source commits and the prototype tag. Future changes use normal Git history and pull requests. GitHub sync and Site deployment are separate actions.

## License

Copyright (c) 2026 KP Labs. All rights reserved. See LICENSE.
