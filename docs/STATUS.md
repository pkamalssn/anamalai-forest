# Current status

Updated: 7 September 2026.

## Delivery

- Live: https://anamalai-forest.vercel.app (Vercel project `anamalai-forest` under Kamal Prakash's projects, production, deployed 7 September 2026 from `main` at `8cac05b`).
- Static deployment from `dist/` (see `vercel.json` and `.vercelignore`). The ChatGPT Site at the old address is no longer updated and must not be treated as the live version.
- The earlier Site identity in `.openai/hosting.json` is kept only so the repository checks pass.

## GitHub

- Destination: `pkamalssn/anamalai-forest`, private.
- `main`: `8cac05b`, the merge of PR #2 (the 7 September rebuild, which also carried the 6 September fidelity pass from PR #1). Both PRs are merged.

## Validation

On 7 December 2026, the live entrance view was captured and inspected at 1600x900 in headless Linux Chrome using SwiftShader. This is visual evidence for that view only, not a device performance test. The capture is in `docs/screenshot.png`.

Passed locally on 7 September 2026: `node scripts/check-repo.mjs`, `node scripts/check-scene.mjs` and `node --experimental-vm-modules scripts/check-runtime.mjs`.

Visual evidence: every named view (entrance, mid, up, side, far, evening, mist) was rendered with `npm run shots` in a headless Chrome on an Apple M2 Pro at 1600x900 and inspected. High detail draws about 9 million triangles in about 15 ms per frame there; Balanced about 13 ms at the same pixel ratio, and much less on a Retina display where its pixel ratio is lower. Shader compile errors are printed by the tool and there were none in the final run.

Not verified: real phones, older integrated GPUs, and the full interaction flow on touch devices.

## Next work

1. Review the live site on a phone and a laptop with an integrated GPU.
2. Measure Balanced quality on an integrated GPU laptop and a mid range Android phone; lower the mobile understory radii if needed.
3. Consider compressed textures (KTX2) to cut the 30 MB first load.

## Existing history

| Milestone | Original source commit |
| --- | --- |
| Initial prototype | `6f0d4ee81df759998a63d8a6096bd830a08965f6` |
| Photographic texture rebuild | `afd83c38d9bc47e9c69bacfb613b29aefe004ea3` |

Both commits and the `v1-prototype` tag are preserved in `history/pre-github.bundle`.
