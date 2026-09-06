# Current status

Updated: 6 September 2026.

## Live forest

- URL: https://anamalai-forest.storyteller-kp.chatgpt.site
- Site version: 5, successfully published on 6 September 2026 at 04:18 UTC.
- Live source commit: `1d3e233578f70de615624f98bc5c2340fc20d8b8`.
- Saved version ID: `appgprj_6a9c5b4411448191a156ccf610b858da~appgver_3ec80a66d22081919ed1468dd0be1ba8`.
- Deployment ID: `appgdep_6a9ce961f25c8191a671c3fe25057288`, verified `succeeded`.
- Version 3 retains the unpublished integration checkpoint `64e799f89e85e18562f8b68ccb97bfcb474c9c59`.
- Delivery: the recovered fidelity update and final camera-tilt visibility fix are live. Owner-only access is verified. Subsequent documentation commits do not change the deployed app.

## GitHub

- Destination: `pkamalssn/anamalai-forest`.
- Requested visibility: private.
- Last verified visibility: private on 6 September 2026 through the GitHub connector.
- Original import: complete on `main` at `83b2d33f3a1b2e9a3d68cafd305abcc476f33362`. All 47 paths, modes and blob hashes were verified through the remote tree. Root tree `c04c2296673960b2b96882f060d390a2e4582b8c` exactly matches local source `6a348ad`.
- Fidelity branch: `fix/forest-fidelity`, with [draft PR #1](https://github.com/pkamalssn/anamalai-forest/pull/1), unmerged.
- Release checkpoint: `0d4719e268188b6eb61f3cda7751dc603e8fbff8`. All 61 paths, modes and blob hashes match live source `1d3e233`; root tree `14b5e70905e36a22d85ecb10e50713b0f23930a8` was verified remotely.
- Branch rules: GitHub returned 403 on 6 September 2026, stating that this private repository needs GitHub Pro for rulesets. Keep it private. The PR workflow is documented, but server-enforced rules are unavailable under the current plan.
- CI workflow: [Validate run 2](https://github.com/pkamalssn/anamalai-forest/actions/runs/34011315886) completed successfully for release checkpoint `0d4719e`. Local checks pass too. Later documentation-only commits may have separate runs.

Update this section immediately after privacy changes, import, CI execution, or branch-rule setup.

## Validation

Passed locally: module syntax, local asset references, all 27 texture hashes and image decodes, twelve tree variants at three detail levels, crown consistency, finite geometry, valid indices, and instance capacity across several camera positions. Desktop and mobile app simulations pass startup, frame updates, atmosphere changes, walking, reset, detail switching and stale texture cancellation.

Not verified: GPU shader compilation, appearance against the reference, desktop or phone frame rates, and the full interaction flow on real devices. The simulation uses renderer and DOM substitutes; it does not render pixels. The plain static project has no supported supervised browser preview in this environment.

The camera-tilt regression check failed on the old code, then passed with the fix. It covers upward and downward views, consistency with a forced visibility refresh, and unchanged-camera reuse.

## Next work

1. Inspect foreground leaves and bark, canopy density, contact shadows, movement, and detail transitions against the recovered reference on a real browser/device.
2. Address concrete visual feedback on the existing branch. Merge the PR only when authorized.

## Existing history

| Milestone | Original source commit |
| --- | --- |
| Initial prototype | `6f0d4ee81df759998a63d8a6096bd830a08965f6` |
| Photographic texture rebuild | `afd83c38d9bc47e9c69bacfb613b29aefe004ea3` |

Both commits and the `v1-prototype` tag are preserved in `history/pre-github.bundle`. The bundle does not contain the later handoff changes. Those must be preserved in the normal repository history.
