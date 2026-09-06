# Changes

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
