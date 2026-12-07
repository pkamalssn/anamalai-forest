# Changes

## Public readiness cleanup

- Added a live forest link and screenshot to the README, and removed a machine-local path from the handoff notes.

## Shola forest rebuild · 7 September 2026

- Trees: three archetypes (emergent, canopy, understory) with buttress fins, secondary branching, dense leaf sprays from fifteen leaflet cut-outs, and compound leaf cards for distant detail levels. Bark tiles once per metre without shear.
- Materials: per tree bark tint, moss on lower trunks and bough tops, leaf translucency against sun and sky, darker damp floor with moss patches, darker sedge and fern colours. Bark diffuse loads at 2K.
- Lighting: green tinted ambient, stronger dappled sun, retuned morning, mist and evening modes.
- Sky and post: procedural humid sky with clouds and sun glow, world-space instanced sun shafts, quarter resolution bloom and a tone curve.
- Understory: bigger ferns, sedge tufts, three broad leaved shrub forms crowding the trail edges, dense litter, mossy fallen logs with ferns, epiphytic ferns on trunks, and 150 twisted lianas.
- Tooling: `window.__forestDebug` renders on demand; `npm run shots` captures named views and frame times in a headless Chrome with a real GPU.
- Delivery: static Vercel deployment from `dist/`. The ChatGPT Site is no longer the target.

Validation: repository, geometry and runtime checks pass. Screenshots of all views were inspected on an M2 Pro at 1600x900; High detail renders about 9 million triangles at around 15 ms per frame there. Phone performance is not yet measured.

## Sky, light shafts and bloom · 7 September 2026

- Replaced the flat sky gradient with a humid daylight sky: drifting fbm cumulus and haze bands, a sun disc with glow and forward scattering, a blue-leaning zenith, and a horizon that still follows the fog colour. The sky is rendered above 1.0 in linear HDR so crown gaps read as luminous and leaves in front of them become back-lit silhouettes.
- Added world-space sun shafts (`dist/lib/lightshafts.js`): up to 54 instanced soft quads aligned with the light direction, placed in the crown band and seeded per 40 m cell so they stay put while walking. They are additive, depth-tested, write no depth, fade near the camera, at distance, at the beam ends and in fog, and use no screen-space sampling. Strength per atmosphere: strong in morning and evening, faint in mist, with an optional `shafts` field per mode.
- Post pass now adds a quarter-resolution bloom (bright pass, separable blur, low additive weight; off on mobile) and a gentle tone curve with a small shadow lift, mid-tone contrast and saturation. The MSAA HDR target, ACES and the `exposure` uniform are unchanged.
- Dust motes now wrap around the camera and brighten inside the shaft band.

Validation: repository, scene and runtime simulation checks pass. Headless Chrome screenshots at 1600x900 High on an M2 Pro were inspected for up, entrance, evening and mist views; median frame time stayed between 11.5 and 11.8 ms.

## Canopy visibility · 6 September 2026

- Refresh visible trees when the camera tilts up or down. Previously, distant canopy could remain culled until walking or turning sideways.
- Added a regression check for upward and downward views, consistency with a forced refresh, and unchanged-camera reuse. The check failed before the fix and passes after it.

## Fidelity pass · 6 September 2026

- Recovered the interrupted source and eleven higher-resolution texture files.
- Removed radial screen-space light shafts and the broad depth-contact filter. Added analytic world-space height fog, leaving the foreground clearer.
- Added twelve tree variants, mixed tree sizes, branched leaf arrangements, and consistent crown positions between detail levels.
- Derived visibility bounds from each tree form and scale so smaller trees are not culled using mature-tree positions.
- Used alpha-cut foliage and matching animated leaf depth materials for shadows.
- Connected High detail and Balanced to actual texture resolution. Fixed rapid-switch cancellation and preserved explicit quality choices.
- Reduced direct-light intensity, raised ambient fill, and increased desktop High detail resolution to a maximum pixel ratio of 2.
- Added startup and frame-loop simulations for desktop and mobile, and a task handoff with frequent remote checkpoints.

Validation: repository checks, all 27 texture decodes, twelve variants across three detail levels, instance capacities, and simulated startup and controls pass. GPU compilation, visual comparison, and device performance remain unverified.

Rendering basis: [NVIDIA GPU Gems 3, chapter 13](https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-13-volumetric-light-scattering-post-process) describes foreground and screen-boundary artifacts in screen-space light scattering. The new fog pass uses scene positions and distance, with no image-space radial sampling.

## Repository handoff · 6 September 2026

- Added agent instructions, a PR workflow, ownership, and current status.
- Added automated repository checks and a pinned GitHub Actions workflow.
- Preserved the original source commits in a verified Git history bundle.
- Replaced stale workspace paths in the asset manifest with repository paths.
- Removed em dashes from current text, including vendor documentation comments.
- Prepared the GitHub import. Upload is pending private repository visibility.

This change does not publish a new forest version.

## Version 2 · 5 September 2026

- Replaced painted bark and soil with photographic CC0 material sets.
- Replaced canopy branch cards with individually shaped, curved, textured leaves.
- Rebuilt trees with continuous curved trunks, boughs, twig geometry, and surface roots.
- Expanded from the initial 650-tree target to 3,808 deterministic tree placements.
- Added six tree variants with three levels of detail.
- Added whole-world distributions for 40,000 ferns, 2,520,000 grass blades, and 4,800 shrubs.
- Added depth-based contact shading, depth-occluded light scattering, and filmic tone mapping.
- Added High detail and Balanced controls, and nearby groundcover selection.
- Preserved walking, guided travel, touch controls, reset, fullscreen, atmosphere choices, and opt-in audio.
- Retained asset provenance and a repeatable geometry validation command.

Validation: syntax, local asset references, image decoding, finite geometry, valid indices, and instance-capacity checks passed. Browser visuals and actual device frame rates remain unverified.

## Version 1 · 5 September 2026

Initial procedural forest and interaction prototype, retained in Git as `v1-prototype`.
