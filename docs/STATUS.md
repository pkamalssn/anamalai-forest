# Current status

Updated: 6 September 2026.

## Live forest

- URL: https://anamalai-forest.storyteller-kp.chatgpt.site
- Site version: 4, successfully published on 6 September 2026 at 03:57 UTC.
- Live source commit: `538c7466026b7278bb9b8a91c8807209e2da9d8e`.
- Saved version ID: `appgprj_6a9c5b4411448191a156ccf610b858da~appgver_104842fd994481919896259efe774255`.
- Deployment ID: `appgdep_6a9ce49adb4c81919538eab4f910ec03`, verified `succeeded`.
- Version 3 retains the unpublished integration checkpoint `64e799f89e85e18562f8b68ccb97bfcb474c9c59`.
- Current work: finish GitHub import and review branch. The recovered fidelity update is live; subsequent handoff-only commits do not change the deployed app.

## GitHub

- Destination: `pkamalssn/anamalai-forest`.
- Requested visibility: private.
- Last verified visibility: private on 6 September 2026 through the GitHub connector.
- Original import: complete on `main` at `83b2d33f3a1b2e9a3d68cafd305abcc476f33362`. All 47 paths, modes and blob hashes were verified through the remote tree. Root tree `c04c2296673960b2b96882f060d390a2e4582b8c` exactly matches local source `6a348ad`.
- Fidelity branch: source and textures are transferring for a separate PR.
- Branch rules: GitHub returned 403 on 6 September 2026, stating that this private repository needs GitHub Pro for rulesets. Keep it private. The PR workflow is documented, but server-enforced rules are unavailable under the current plan.
- CI workflow: present on GitHub. No run was returned for the imported main commit; local checks pass. Hosted CI is not claimed as passed.

Update this section immediately after privacy changes, import, CI execution, or branch-rule setup.

## Validation

Passed locally: module syntax, local asset references, all 27 texture hashes and image decodes, twelve tree variants at three detail levels, crown consistency, finite geometry, valid indices, and instance capacity across several camera positions. Desktop and mobile app simulations pass startup, frame updates, atmosphere changes, walking, reset, detail switching and stale texture cancellation.

Not verified: GPU shader compilation, appearance against the reference, desktop or phone frame rates, and the full interaction flow on real devices. The simulation uses renderer and DOM substitutes; it does not render pixels. The plain static project has no supported supervised browser preview in this environment.

## Next work

The camera-pitch visibility correction is in the checkout. Its regression test reproduced the previous failure. Publish it after checks pass; version 4 remains live until the new deployment succeeds.

1. Finish the fidelity review branch and record its PR and remote tree verification.
2. Confirm GitHub Actions results when a run is available.
3. Inspect foreground leaves and bark, canopy density, contact shadows, movement, and detail transitions against the recovered reference on a real browser/device.

## Existing history

| Milestone | Original source commit |
| --- | --- |
| Initial prototype | `6f0d4ee81df759998a63d8a6096bd830a08965f6` |
| Photographic texture rebuild | `afd83c38d9bc47e9c69bacfb613b29aefe004ea3` |

Both commits and the `v1-prototype` tag are preserved in `history/pre-github.bundle`. The bundle does not contain the later handoff changes. Those must be preserved in the normal repository history.
