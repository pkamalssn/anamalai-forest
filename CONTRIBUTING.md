# Git workflow

## Everyday changes

1. Fetch the latest remote state and inspect local changes.
2. Create a short-lived branch from the current main branch.
3. Make one coherent change. Keep generated archives and local credentials out of ordinary commits.
4. Run the relevant checks and review the diff.
5. Update docs affected by the change.
6. Push the branch and open a PR using the template.
7. Merge when checks pass, review is complete, and the user has authorized the merge.

The initial import of this existing project is the only bootstrap exception to the PR workflow. Preserve the old history during that import.

## Checks

```sh
node scripts/check-repo.mjs
node scripts/check-scene.mjs
node --experimental-vm-modules scripts/check-runtime.mjs
git diff --check
```

Repository checks cover syntax, local imports, asset hashes, required handoff files, and prohibited punctuation. Scene checks cover geometry, crown consistency and instance buffers. Runtime checks simulate app startup, frames, atmosphere and quality controls. These commands do not test GPU rendering or frame rate.

For visual changes, record the browser, device, viewport, quality mode, atmosphere, and camera position when testing is available. Include what was inspected and any remaining issue. Do not substitute placement counts for visual evidence.

## Commit and PR writing

- Use a short, specific title: `Fix foliage shadow clipping` or `Add asset integrity checks`.
- Explain the problem, the change, and validation. Keep claims tied to evidence.
- No em dashes, filler, or automatic claims of completion.
- Keep unrelated refactors out of the same PR.

## GitHub settings

The intended policy for `main` is PR-based changes, passing `Repository checks`, resolved review discussions, and no force pushes or branch deletion. Use required approvals only when an eligible reviewer is available.

These are repository policy instructions. Server-side enforcement must be configured and verified in GitHub. GitHub's rulesets API currently returns 403 because this private repository requires GitHub Pro for that feature. Keep the repo private; follow the PR policy without claiming enforced rules. See `docs/STATUS.md` for the verified state.

## Releases and backups

- Read and maintain `docs/RESUME.md`. Push a checkpoint after each coherent slice and at most 15 minutes apart during active editing. Verify the remote commit before claiming the work is saved.
- Label incomplete checkpoints and record their failing or untested behavior. Keep them separate from published Site versions.
- At a session boundary, record the exact next action and any unsynced commits. Continuing work must not depend on the old conversation remaining available.

- Tag accepted milestones with a clear version name. Keep the code commit and live Site version in the release notes.
- Never treat GitHub sync as a Site deployment.
- Keep the original history bundle intact. It preserves the source commits from before the GitHub import.
- Keep credentials out of remote URLs, scripts, commits, and screenshots.
- Confirm GitHub privacy before the initial upload or a new backup destination.
